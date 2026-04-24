// ================================================================
// Database Query Utilities
// ================================================================

import { v4 as uuidv4 } from 'uuid';
import { pool } from './pool.js';
import { logger } from '../middleware/logger.js';
import { encryptText, decryptText } from '../utils/encryption.js';

export const db = {
  // ================================================================
  // USERS
  // ================================================================
  async createUser(guest = true, locale = 'en', ageGroup = null) {
    const userId = uuidv4();
    const result = await pool.query(
      `INSERT INTO users (user_id, guest, locale, age_group)
       VALUES ($1, $2, $3, $4)
       RETURNING user_id, guest, locale`,
      [userId, guest, locale, ageGroup]
    );
    return result.rows[0];
  },

  async getUserById(userId) {
    const result = await pool.query(
      'SELECT * FROM users WHERE user_id = $1 AND deleted_at IS NULL',
      [userId]
    );
    return result.rows[0];
  },

  // ================================================================
  // SESSIONS
  // ================================================================
  async createSession(userId, channel = 'web', ipAddress = null, userAgent = null) {
    const sessionId = uuidv4();
    const result = await pool.query(
      `INSERT INTO sessions (session_id, user_id, channel, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING session_id, user_id, risk_level, started_at`,
      [sessionId, userId, channel, ipAddress, userAgent]
    );
    return result.rows[0];
  },

  async getSessionById(sessionId) {
    const result = await pool.query(
      'SELECT * FROM sessions WHERE session_id = $1',
      [sessionId]
    );
    return result.rows[0];
  },

  async updateSessionRiskLevel(sessionId, riskLevel) {
    const result = await pool.query(
      `UPDATE sessions SET risk_level = $1, risk_flagged_at = NOW()
       WHERE session_id = $2
       RETURNING session_id, risk_level`,
      [riskLevel, sessionId]
    );
    return result.rows[0];
  },

  async endSession(sessionId) {
    const result = await pool.query(
      'UPDATE sessions SET ended_at = NOW() WHERE session_id = $1',
      [sessionId]
    );
    return result.rowCount > 0;
  },

  // ================================================================
  // MESSAGES
  // ================================================================
  async saveMessage(sessionId, role, contentPlaintext, tokensUsed = 0) {
    const messageId = uuidv4();
    const { ciphertext, iv } = encryptText(contentPlaintext);
    const result = await pool.query(
      `INSERT INTO messages (message_id, session_id, role, content_encrypted, content_iv, tokens_used)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING message_id, role, created_at`,
      [messageId, sessionId, role, ciphertext, iv, tokensUsed]
    );
    return result.rows[0];
  },

  async getSessionMessages(sessionId, limit = 10) {
    const result = await pool.query(
      `SELECT message_id, role, content_encrypted, content_iv, created_at
       FROM messages
       WHERE session_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [sessionId, limit]
    );

    // Return in chronological order, decrypted for prompt/context use.
    const rows = result.rows.reverse();
    return rows.map((row) => ({
      message_id: row.message_id,
      role: row.role,
      content: decryptText(row.content_encrypted, row.content_iv),
      created_at: row.created_at,
    }));
  },

  // ================================================================
  // MOOD ENTRIES
  // ================================================================
  async logMood(userId, value, notePlaintext = null) {
    const moodId = uuidv4();
    const moodLabels = ['overwhelmed', 'anxious', 'sad', 'neutral', 'calm', 'happy'];
    const moodLabel = moodLabels[value] || null;

    let noteEncrypted = null;
    let noteIv = null;
    if (notePlaintext) {
      const enc = encryptText(notePlaintext);
      noteEncrypted = enc.ciphertext;
      noteIv = enc.iv;
    }

    const result = await pool.query(
      `INSERT INTO mood_entries (mood_id, user_id, value, mood_label, note_encrypted, note_iv)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING mood_id, value, created_at`,
      [moodId, userId, value, moodLabel, noteEncrypted, noteIv]
    );
    return result.rows[0];
  },

  async getUserMoodHistory(userId, days = 7) {
    const result = await pool.query(
      `SELECT mood_id, value, mood_label, created_at
       FROM mood_entries
       WHERE user_id = $1 AND created_at > NOW() - INTERVAL '${days} days'
       ORDER BY created_at ASC`,
      [userId]
    );
    return result.rows;
  },

  // ================================================================
  // RISK EVENTS
  // ================================================================
  async logRiskEvent(sessionId, messageId, riskLevel, riskMethod, riskConfidence) {
    const eventId = uuidv4();
    const result = await pool.query(
      `INSERT INTO risk_events (event_id, session_id, message_id, risk_level, risk_method, risk_confidence)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING event_id, risk_level, detected_at`,
      [eventId, sessionId, messageId, riskLevel, riskMethod, riskConfidence]
    );
    return result.rows[0];
  },

  async getRecentRiskEvents(limit = 100) {
    const result = await pool.query(
      `SELECT event_id, session_id, risk_level, risk_method, detected_at
       FROM risk_events
       ORDER BY detected_at DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows;
  },

  // ================================================================
  // HELPLINES
  // ================================================================
  async getHelplinesByRegion(region = null) {
    if (region) {
      const result = await pool.query(
        `SELECT helpline_id, name, phone, hours_description, availability, website
         FROM helplines
         WHERE $1 = ANY(regions) OR 'global' = ANY(regions)
         ORDER BY availability DESC`,
        [region]
      );
      return result.rows;
    }

    // Return global helplines
    const result = await pool.query(
      `SELECT helpline_id, name, phone, hours_description, availability, website
       FROM helplines
       WHERE 'global' = ANY(regions)
       ORDER BY availability DESC`
    );
    return result.rows;
  },

  // ================================================================
  // CONSENTS (DPDP)
  // ================================================================
  async grantConsent(userId, type) {
    const consentId = uuidv4();
    const result = await pool.query(
      `INSERT INTO consents (consent_id, user_id, type, granted, granted_at)
       VALUES ($1, $2, $3, true, NOW())
       ON CONFLICT (user_id, type) DO UPDATE SET granted = true, granted_at = NOW()
       RETURNING consent_id, type, granted`,
      [consentId, userId, type]
    );
    return result.rows[0];
  },

  async hasConsent(userId, type) {
    const result = await pool.query(
      `SELECT granted FROM consents WHERE user_id = $1 AND type = $2`,
      [userId, type]
    );
    return result.rows[0]?.granted || false;
  },

  // ================================================================
  // ANALYTICS
  // ================================================================
  async logAnalyticsEvent(sessionId, eventType, locale = 'en', ageGroup = null, riskLevel = 'none') {
    const result = await pool.query(
      `INSERT INTO analytics_events (event_id, session_id, event_type, locale, age_group, risk_level)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)
       RETURNING event_id`,
      [sessionId, eventType, locale, ageGroup, riskLevel]
    );
    return result.rows[0];
  },

  // ================================================================
  // AUDIT LOG
  // ================================================================
  async logAuditEvent(service, action, resourceType, resourceId, userId = null, status = 'success', error = null) {
    await pool.query(
      `INSERT INTO audit_log (log_id, service, action, resource_type, resource_id, user_id, status, error_message)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7)`,
      [service, action, resourceType, resourceId, userId, status, error]
    );
  },
};

export default db;

// ================================================================
// Context Manager - Manages Session Context & History
// ================================================================

import { createClient } from 'redis';
import { config } from '../config/env.js';
import { logger } from '../middleware/logger.js';
import { db } from '../db/queries.js';

const memoryStore = new Map();
let redis = null;
let redisReady = false;

function buildRedisUrl() {
  const host = config.REDIS_HOST || 'localhost';
  const port = config.REDIS_PORT || 6379;
  const dbIndex = Number.isFinite(config.REDIS_DB) ? config.REDIS_DB : 0;

  if (config.REDIS_PASSWORD) {
    return `redis://:${encodeURIComponent(config.REDIS_PASSWORD)}@${host}:${port}/${dbIndex}`;
  }
  return `redis://${host}:${port}/${dbIndex}`;
}

async function initRedis() {
  try {
    redis = createClient({ url: buildRedisUrl() });
    redis.on('error', (err) => logger.error({ error: 'Redis error', details: err?.message || err }));
    await redis.connect();
    redisReady = true;
    logger.info({ message: 'Connected to Redis' });
  } catch (error) {
    redisReady = false;
    redis = null;
    logger.warn({ message: 'Redis unavailable, using in-memory context store', details: error.message });
  }
}

// Best-effort connect; app still works without Redis.
initRedis();

export class ContextManager {
  constructor() {
    this.sessionContextKey = (sessionId) => `context:${sessionId}`;
    this.sessionMessagesKey = (sessionId) => `messages:${sessionId}`;
    this.contextTTL = config.SESSION_TTL || 1800000; // 30 min in ms
  }

  async getSessionContext(sessionId) {
    try {
      const key = this.sessionContextKey(sessionId);
      if (redisReady) {
        const context = await redis.get(key);
        return context ? JSON.parse(context) : null;
      }
      const mem = memoryStore.get(key);
      return mem ? mem.value : null;
    } catch (error) {
      logger.error({ error: 'Failed to get session context', sessionId });
      return null;
    }
  }

  async setSessionContext(sessionId, context) {
    try {
      const key = this.sessionContextKey(sessionId);
      const ttlSeconds = Math.ceil(this.contextTTL / 1000);

      if (redisReady) {
        await redis.setEx(key, ttlSeconds, JSON.stringify(context));
        return;
      }

      memoryStore.set(key, { value: context, expiresAt: Date.now() + ttlSeconds * 1000 });
    } catch (error) {
      logger.error({ error: 'Failed to set session context', sessionId });
    }
  }

  async getConversationHistory(sessionId, limit = 10) {
    try {
      // Try Redis first (cached)
      const cacheKey = this.sessionMessagesKey(sessionId);
      if (redisReady) {
        const cached = await redis.get(cacheKey);
        if (cached) {
          const messages = JSON.parse(cached);
          return messages.slice(-limit);
        }
      } else {
        const mem = memoryStore.get(cacheKey);
        if (mem && mem.expiresAt > Date.now()) {
          return mem.value.slice(-limit);
        }
      }

      // Fall back to database
      const messages = await db.getSessionMessages(sessionId, limit);

      // Cache for next 30 min
      const ttlSeconds = Math.ceil(this.contextTTL / 1000);
      if (redisReady) {
        await redis.setEx(cacheKey, ttlSeconds, JSON.stringify(messages));
      } else {
        memoryStore.set(cacheKey, { value: messages, expiresAt: Date.now() + ttlSeconds * 1000 });
      }

      return messages;
    } catch (error) {
      logger.error({ error: 'Failed to get conversation history', sessionId });
      return [];
    }
  }

  async addMessageToHistory(sessionId, message) {
    try {
      // Get current history
      const history = await this.getConversationHistory(sessionId);
      history.push(message);

      // Keep only last 10 messages
      const trimmed = history.slice(-10);

      // Update cache
      const cacheKey = this.sessionMessagesKey(sessionId);
      const ttlSeconds = Math.ceil(this.contextTTL / 1000);
      if (redisReady) {
        await redis.setEx(cacheKey, ttlSeconds, JSON.stringify(trimmed));
      } else {
        memoryStore.set(cacheKey, { value: trimmed, expiresAt: Date.now() + ttlSeconds * 1000 });
      }

      return trimmed;
    } catch (error) {
      logger.error({ error: 'Failed to add message to history', sessionId });
      return [];
    }
  }

  async clearSessionContext(sessionId) {
    try {
      const keys = [this.sessionContextKey(sessionId), this.sessionMessagesKey(sessionId)];
      if (redisReady) {
        await redis.del(keys);
      } else {
        for (const k of keys) memoryStore.delete(k);
      }
    } catch (error) {
      logger.error({ error: 'Failed to clear session context', sessionId });
    }
  }
}

export const contextManager = new ContextManager();
export default contextManager;

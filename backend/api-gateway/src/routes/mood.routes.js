// ================================================================
// Mood Routes
// ================================================================

import express from 'express';
import { validateRequest, schemas } from '../middleware/validate.js';
import { db } from '../db/queries.js';

const router = express.Router();

// POST /api/v1/mood
router.post('/', validateRequest(schemas.logMood), async (req, res, next) => {
  try {
    const { value, note } = req.validated.body;
    const { sessionId } = req;

    // Get session and user
    const session = await db.getSessionById(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Log mood
    const mood = await db.logMood(session.user_id, value, note || null);

    // Log analytics
    await db.logAnalyticsEvent(sessionId, 'mood_logged', 'en', null, 'none');

    res.json({
      moodId: mood.mood_id,
      value: mood.value,
      createdAt: mood.created_at,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/mood
router.get('/', async (req, res, next) => {
  try {
    const { sessionId } = req;
    const session = await db.getSessionById(sessionId);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    const moods = await db.getUserMoodHistory(session.user_id, 30);

    res.json({
      moods,
      count: moods.length,
      averageMood: moods.length > 0
        ? (moods.reduce((sum, m) => sum + m.value, 0) / moods.length).toFixed(2)
        : 0,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

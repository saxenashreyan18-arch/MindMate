// ================================================================
// Authentication Routes
// ================================================================

import express from 'express';
import { generateGuestToken } from '../middleware/auth.js';
import { validateRequest, schemas } from '../middleware/validate.js';
import { authRateLimit } from '../middleware/rateLimit.js';
import { db } from '../db/queries.js';
import { AppError } from '../middleware/errorHandler.js';
import { logger } from '../middleware/logger.js';

const router = express.Router();

// POST /api/v1/auth/guest
// Create a guest session (no login required)
router.post('/guest', authRateLimit, validateRequest(schemas.createGuestSession), async (req, res, next) => {
  try {
    const { locale } = req.validated.body;

    // Create guest user
    const user = await db.createUser(true, locale);
    logger.info({ message: 'Guest user created', userId: user.user_id });

    // Create session
    const session = await db.createSession(
      user.user_id,
      'web',
      req.headers['x-forwarded-for'] || req.ip,
      req.headers['user-agent']
    );

    // Generate token
    const token = generateGuestToken(session.session_id, user.user_id, locale);

    // Log analytics
    await db.logAnalyticsEvent(session.session_id, 'session_started', locale);

    res.json({
      sessionId: session.session_id,
      userId: user.user_id,
      token,
      expiresIn: '24h',
      type: 'guest',
    });
  } catch (error) {
    next(error);
  }
});

export default router;

// ================================================================
// Authentication Middleware
// ================================================================

import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { logger } from './logger.js';
import { AppError } from './errorHandler.js';

export const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError('Missing authorization header', 401);
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new AppError('Invalid authorization header format', 401);
    }

    const token = parts[1];

    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      req.user = decoded;
      req.sessionId = decoded.sessionId;
      req.userId = decoded.userId;
      next();
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new AppError('Token expired', 401);
      }
      throw new AppError('Invalid token', 401);
    }
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    logger.error({ error: error.message });
    res.status(500).json({ error: 'Authentication failed' });
  }
};

export const generateGuestToken = (sessionId, userId, locale = 'en') => {
  const payload = {
    sessionId,
    userId,
    type: 'guest',
    locale,
    iat: Math.floor(Date.now() / 1000),
  };

  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRY });
};

export const generateUserToken = (userId, sessionId) => {
  const payload = {
    userId,
    sessionId,
    type: 'registered',
    iat: Math.floor(Date.now() / 1000),
  };

  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRY });
};

export default authMiddleware;

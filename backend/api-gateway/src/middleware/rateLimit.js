// ================================================================
// Rate Limiting Middleware
// ================================================================

import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

// General rate limiter: 100 requests per minute per IP
export const rateLimitMiddleware = rateLimit({
  windowMs: config.RATE_WINDOW,
  max: config.RATE_LIMIT,
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  keyGenerator: (req) => {
    // Use X-Forwarded-For for proxy scenarios
    return req.headers['x-forwarded-for'] || req.ip;
  },
  handler: (req, res) => {
    res.status(429).json({
      error: 'Rate limit exceeded',
      retryAfter: req.rateLimit.resetTime,
    });
  },
});

// Strict rate limiter for auth endpoints: 10 requests per hour
export const authRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: 'Too many auth attempts, please try again later',
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for'] || req.ip;
  },
});

// WebSocket rate limiter helper
export const windowRateLimit = {
  maxMessagesPerMinute: 60,
  maxConnectionsPerIP: 5,
};

export default rateLimitMiddleware;

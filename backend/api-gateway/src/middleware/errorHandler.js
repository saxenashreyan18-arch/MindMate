// ================================================================
// Error Handling Middleware
// ================================================================

import { logger } from './logger.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, details = {}) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export const errorHandler = (err, req, res, next) => {
  const requestId = req.id || 'unknown';

  // Default error details
  let statusCode = 500;
  let message = 'Internal Server Error';
  let details = {};

  // Handle known app errors
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  }
  // Handle JWT errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token expired';
  }
  // Handle validation errors (Joi)
  else if (err.isJoi) {
    statusCode = 400;
    message = 'Validation error';
    details.validation = err.details.map((d) => ({
      field: d.path.join('.'),
      message: d.message,
    }));
  }
  // Handle database errors
  else if (err.code === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Service Unavailable - Database connection failed';
  }

  // Log error
  logger.error({
    requestId,
    statusCode,
    error: message,
    details,
    stack: err.stack,
    originalError: err.message,
  });

  // Send error response
  res.status(statusCode).json({
    error: message,
    statusCode,
    requestId,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    ...(Object.keys(details).length > 0 && { details }),
  });
};

export default errorHandler;

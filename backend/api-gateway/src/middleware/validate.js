// ================================================================
// Request Validation Middleware (Joi)
// ================================================================

import Joi from 'joi';
import { AppError } from './errorHandler.js';

export const validateRequest = (schema) => {
  return async (req, res, next) => {
    try {
      const { error, value } = schema.validate({
        body: req.body,
        query: req.query,
        params: req.params,
      }, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        const details = error.details.map((d) => ({
          field: d.path.join('.'),
          message: d.message,
          type: d.type,
        }));

        throw new AppError('Validation error', 400, { validation: details });
      }

      // Attach validated values to request
      req.validated = value;
      next();
    } catch (err) {
      next(err);
    }
  };
};

// Validation schemas
export const schemas = {
  createGuestSession: Joi.object({
    body: Joi.object({
      locale: Joi.string().valid('en', 'hi').default('en'),
      timezone: Joi.string().default('Asia/Kolkata'),
    }),
  }),

  sendMessage: Joi.object({
    body: Joi.object({
      message: Joi.string().trim().required().max(500),
      locale: Joi.string().valid('en', 'hi').default('en'),
    }),
  }),

  logMood: Joi.object({
    body: Joi.object({
      value: Joi.number().integer().min(0).max(5).required(),
      note: Joi.string().max(200).optional(),
    }),
  }),
};

export default validateRequest;

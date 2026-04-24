// ================================================================
// Structured Logging with Pino
// ================================================================

import pino from 'pino';
import { config } from '../config/env.js';

export const logger = pino({
  level: config.LOG_LEVEL,
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:standard',
      ignore: 'pid,hostname',
      singleLine: false,
    },
  },
});

// Child logger for services
export const createServiceLogger = (serviceName) => logger.child({ service: serviceName });

export default logger;

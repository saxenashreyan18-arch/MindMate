// ================================================================
// Environment Configuration
// ================================================================

import dotenv from 'dotenv';

dotenv.config();

const isProduction = (process.env.NODE_ENV || 'development') === 'production';

function warnInsecureDefault(name) {
  // Keep this noisy so nobody accidentally ships defaults.
  // eslint-disable-next-line no-console
  console.warn(`[mindmate][config] Using insecure default for ${name}. Set ${name} in your environment.`);
}

export const config = {
  // App
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 3000,
  DEBUG: process.env.DEBUG_MODE === 'true',

  // Database
  DATABASE_URL: process.env.DATABASE_URL,
  POSTGRES_HOST: process.env.POSTGRES_HOST || 'localhost',
  POSTGRES_PORT: parseInt(process.env.POSTGRES_PORT, 10) || 5432,
  POSTGRES_DB: process.env.POSTGRES_DB || 'mindmate',
  POSTGRES_USER: process.env.POSTGRES_USER || 'mindmate',
  POSTGRES_PASSWORD: process.env.POSTGRES_PASSWORD,

  // Redis
  REDIS_HOST: process.env.REDIS_HOST || 'localhost',
  REDIS_PORT: parseInt(process.env.REDIS_PORT, 10) || 6379,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD,
  REDIS_DB: parseInt(process.env.REDIS_DB, 10) || 0,

  // JWT
  JWT_SECRET: process.env.JWT_SECRET || (isProduction ? undefined : 'dev-jwt-secret'),
  JWT_EXPIRY: process.env.JWT_EXPIRY || '24h',

  // Encryption
  // Prefer a stable dev key so decrypt works across restarts.
  // For production, you MUST provide a real 32-byte key (64 hex chars recommended).
  ENCRYPTION_KEY:
    process.env.ENCRYPTION_KEY ||
    (isProduction ? undefined : '0000000000000000000000000000000000000000000000000000000000000000'),

  // Anthropic Claude
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  CLAUDE_MODEL: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',
  CLAUDE_MAX_TOKENS: parseInt(process.env.CLAUDE_MAX_TOKENS, 10) || 1000,

  // Safety Service
  SAFETY_SERVICE_URL: process.env.SAFETY_SERVICE_URL || 'http://localhost:8001',

  // CORS
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:5173', 'http://localhost:3000'],

  // Rate Limiting
  RATE_LIMIT: parseInt(process.env.API_RATE_LIMIT, 10) || 100,
  RATE_WINDOW: parseInt(process.env.API_RATE_WINDOW, 10) || 60000,

  // Session
  SESSION_TTL: parseInt(process.env.SESSION_TTL, 10) || 1800000, // 30 min

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
};

// Validate critical config
if (!config.JWT_SECRET) {
  throw new Error('Missing required environment variable: JWT_SECRET');
}
if (!config.ENCRYPTION_KEY) {
  throw new Error('Missing required environment variable: ENCRYPTION_KEY');
}
if (!process.env.JWT_SECRET && !isProduction) warnInsecureDefault('JWT_SECRET');
if (!process.env.ENCRYPTION_KEY && !isProduction) warnInsecureDefault('ENCRYPTION_KEY');

// Optional: Anthropic key. In development we allow running in "mock LLM" mode.
if (!config.ANTHROPIC_API_KEY && isProduction) {
  warnInsecureDefault('ANTHROPIC_API_KEY');
}

export default config;

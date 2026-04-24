// ================================================================
// PostgreSQL Connection Pool
// ================================================================

import pg from 'pg';
import { config } from '../config/env.js';
import { logger } from '../middleware/logger.js';

const { Pool } = pg;

export const pool = new Pool({
  host: config.POSTGRES_HOST,
  port: config.POSTGRES_PORT,
  database: config.POSTGRES_DB,
  user: config.POSTGRES_USER,
  password: config.POSTGRES_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  logger.error({ error: 'Unexpected error on idle client', details: err });
});

// Test connection
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    logger.error({ error: 'Database connection failed', details: err });
  } else {
    logger.info({ message: 'Database connected successfully', timestamp: res.rows[0].now });
  }
});

export default pool;

// ================================================================
// Health & Status Routes
// ================================================================

import express from 'express';
import { pool } from '../db/pool.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    // Check database connectivity
    await pool.query('SELECT 1');

    res.json({
      status: 'healthy',
      service: 'mindmate-api-gateway',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      service: 'mindmate-api-gateway',
      error: 'Database connection failed',
      timestamp: new Date().toISOString(),
    });
  }
});

router.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ready: true });
  } catch (error) {
    res.status(503).json({ ready: false, error: error.message });
  }
});

export default router;

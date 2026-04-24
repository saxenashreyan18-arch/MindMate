// ================================================================
// Resource Routes - Helplines, Articles, Wellness Info
// ================================================================

import express from 'express';
import geoip from 'geoip-lite';
import { db } from '../db/queries.js';

const router = express.Router();

// Helper to get region from IP
function getRegionFromIP(ipAddress) {
  try {
    const geo = geoip.lookup(ipAddress);
    if (geo && geo.country === 'IN') {
      // Try to map to state, default to general India
      return 'rajasthan'; // For MVP, default to Rajasthan
    }
    return 'global';
  } catch (error) {
    return 'global';
  }
}

// GET /api/v1/resources/helplines
router.get('/helplines', async (req, res, next) => {
  try {
    const ipAddress = req.headers['x-forwarded-for'] || req.ip;
    const region = getRegionFromIP(ipAddress);

    const helplines = await db.getHelplinesByRegion(region);

    res.json({
      helplines,
      region,
      count: helplines.length,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/resources/articles
router.get('/articles', (req, res) => {
  // Static articles for MVP (future: load from DB)
  const articles = [
    {
      id: '1',
      title: 'Understanding Anxiety',
      category: 'anxiety',
      summary: 'Learn about anxiety, its triggers, and coping strategies.',
      url: '#',
    },
    {
      id: '2',
      title: 'Exam Stress Management',
      category: 'exam-stress',
      summary: 'Tips for managing stress during exam season.',
      url: '#',
    },
    {
      id: '3',
      title: 'Sleep Hygiene Tips',
      category: 'sleep',
      summary: 'How to improve your sleep quality.',
      url: '#',
    },
    {
      id: '4',
      title: 'Social Media & Mental Health',
      category: 'social-media',
      summary: 'Understanding the impact of social media on wellbeing.',
      url: '#',
    },
  ];

  res.json({ articles, count: articles.length });
});

// GET /api/v1/resources/crisis-info
router.get('/crisis-info', (req, res) => {
  res.json({
    message: 'If you\'re in crisis, please reach out for help.',
    helpline: 'Vandrevala Foundation: 1860-2662-345',
    available: '24/7',
    alternatives: [
      'iCall: 9152987821 (Mon-Sat, 8am-10pm)',
      'AASRA: 9820466726 (24/7)',
      'Emergency: 112 (24/7)',
    ],
  });
});

export default router;

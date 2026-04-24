// ================================================================
// Chat Routes
// ================================================================

import express from 'express';
import { validateRequest, schemas } from '../middleware/validate.js';
import { db } from '../db/queries.js';
import { orchestrator } from '../services/orchestrator.js';
import { logger } from '../middleware/logger.js';
import { contextManager } from '../services/contextManager.js';

const router = express.Router();

// POST /api/v1/chat/message (REST fallback for WebSocket)
router.post('/message', validateRequest(schemas.sendMessage), async (req, res, next) => {
  try {
    const { message, locale } = req.validated.body;
    const { sessionId } = req;

    // Pre-safety scan
    const safetyResult = await orchestrator.callSafetyService(message, 'pre-scan');
    const riskLevel = safetyResult.level || 'none';

    // Log risk event if detected
    if (riskLevel !== 'none') {
      await db.logRiskEvent(sessionId, null, riskLevel, 'api_call', safetyResult.confidence || 0);
    }

    // Generate response
    const stream = await orchestrator.generateResponse(sessionId, message, riskLevel);

    // Collect full response (no streaming for REST)
    let fullResponse = '';
    let tokensUsed = 0;
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
        fullResponse += event.delta.text;
      }
      if (event.type === 'message_delta' && event.usage?.output_tokens) {
        tokensUsed = event.usage.output_tokens;
      }
    }

    // Post-filter safety check (best-effort)
    const post = await orchestrator.callSafetyService(fullResponse, 'post-filter');
    if (post.safe === false) {
      fullResponse =
        "I’m really glad you shared this with me. I can’t help with anything that could harm you, but I’m here with you. What’s been going on today?";
    }

    // Save messages (encrypted at rest inside db layer)
    await db.saveMessage(sessionId, 'user', message, 0);
    await db.saveMessage(sessionId, 'assistant', fullResponse, tokensUsed || 0);

    // Update context cache
    await contextManager.addMessageToHistory(sessionId, { role: 'user', content: message });
    await contextManager.addMessageToHistory(sessionId, { role: 'assistant', content: fullResponse });

    // Update session risk if needed
    if (riskLevel !== 'none') {
      await db.updateSessionRiskLevel(sessionId, riskLevel);
    }

    res.json({
      response: fullResponse,
      riskLevel,
      sessionId,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/v1/chat/sessions
router.get('/sessions', async (req, res, next) => {
  try {
    const { sessionId } = req;
    const session = await db.getSessionById(sessionId);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(session);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/v1/chat/sessions/:id
router.delete('/sessions/:id', async (req, res, next) => {
  try {
    const { id: sessionId } = req.params;
    await db.endSession(sessionId);

    res.json({ success: true, message: 'Session ended' });
  } catch (error) {
    next(error);
  }
});

export default router;

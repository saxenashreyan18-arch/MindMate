// ================================================================
// WebSocket Chat Handler - Real-time Streaming Responses
// ================================================================

import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { logger } from '../middleware/logger.js';
import { orchestrator } from '../services/orchestrator.js';
import { contextManager } from '../services/contextManager.js';
import { db } from '../db/queries.js';
import { windowRateLimit } from '../middleware/rateLimit.js';

export function setupWebSocket(wss) {
  // Map to track connections per IP for rate limiting
  const ipConnections = new Map();

  wss.on('connection', (ws, req) => {
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const requestId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    logger.info({
      message: 'WebSocket connection established',
      requestId,
      clientIp,
    });

    // Rate limit: max 5 connections per IP
    if (!ipConnections.has(clientIp)) {
      ipConnections.set(clientIp, 0);
    }
    const connectionCount = ipConnections.get(clientIp) + 1;
    if (connectionCount > windowRateLimit.maxConnectionsPerIP) {
      ws.close(1008, 'Too many connections from this IP');
      return;
    }
    ipConnections.set(clientIp, connectionCount);

    let sessionId = null;
    let messageCount = 0;
    const messageTimestamps = [];

    ws.on('message', async (data) => {
      try {
        const payload = JSON.parse(data.toString());
        const { token, message, locale = 'en', type = 'chat' } = payload;

        // First message must be auth
        if (!sessionId) {
          // Verify token
          const decoded = jwt.verify(token, config.JWT_SECRET);
          sessionId = decoded.sessionId;

          const existingSession = await db.getSessionById(sessionId);
          if (!existingSession) {
            ws.send(JSON.stringify({ type: 'error', error: 'Invalid session' }));
            ws.close(1008, 'Invalid session');
            return;
          }

          logger.info({
            message: 'WebSocket authenticated',
            requestId,
            sessionId,
          });

          ws.send(JSON.stringify({
            type: 'auth_success',
            sessionId,
            timestamp: new Date().toISOString(),
          }));
          return;
        }

        if (!message) {
          ws.send(JSON.stringify({ type: 'error', error: 'Message required' }));
          return;
        }

        // Rate limit: max 60 messages per minute
        const now = Date.now();
        messageTimestamps.push(now);
        const oneMinuteAgo = now - 60000;
        while (messageTimestamps.length > 0 && messageTimestamps[0] < oneMinuteAgo) {
          messageTimestamps.shift();
        }

        if (messageTimestamps.length > windowRateLimit.maxMessagesPerMinute) {
          ws.send(JSON.stringify({
            type: 'error',
            error: 'Rate limit exceeded',
          }));
          return;
        }

        // Sanitize and truncate message
        const sanitizedMessage = message.trim().substring(0, 500);

        // Send typing indicator
        ws.send(JSON.stringify({
          type: 'typing',
          timestamp: new Date().toISOString(),
        }));

        // Pre-safety scan
        logger.info({
          message: 'Running pre-safety scan',
          requestId,
          sessionId,
        });

        const safetyResult = await orchestrator.callSafetyService(sanitizedMessage, 'pre-scan');
        const riskLevel = safetyResult.level || 'none';

        logger.info({
          message: 'Pre-safety scan complete',
          requestId,
          sessionId,
          riskLevel,
          confidence: safetyResult.confidence,
        });

        // Log risk event if detected
        if (riskLevel !== 'none') {
          await db.logRiskEvent(sessionId, null, riskLevel, safetyResult.method || 'keyword', safetyResult.confidence);
        }

        // Update session risk level
        if (riskLevel !== 'none') {
          await db.updateSessionRiskLevel(sessionId, riskLevel);
        }

        // Send helplines if high risk
        if (riskLevel === 'high') {
          const helplines = await db.getHelplinesByRegion('india');
          ws.send(JSON.stringify({
            type: 'crisis_alert',
            riskLevel: 'high',
            helplines,
            message: 'I notice you might be in distress. Please reach out to someone who can help:',
            timestamp: new Date().toISOString(),
          }));
        }

        // Generate response stream
        logger.info({
          message: 'Generating response',
          requestId,
          sessionId,
          riskLevel,
        });

        const stream = await orchestrator.generateResponse(sessionId, sanitizedMessage, riskLevel);

        // Stream tokens back to client
        let fullResponse = '';
        let tokenCount = 0;

        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            const token = event.delta.text;
            fullResponse += token;
            tokenCount += 1;

            ws.send(JSON.stringify({
              type: 'token',
              token,
              timestamp: new Date().toISOString(),
            }));

            // Send every 3-5 tokens for UI batching (optional)
            if (tokenCount % 4 === 0) {
              ws.send(JSON.stringify({
                type: 'flush',
              }));
            }
          }
          if (event.type === 'message_delta' && event.usage) {
            tokenCount = event.usage.output_tokens;
          }
        }

        // Post-filter safety check (best-effort). If unsafe, tell client to replace.
        const post = await orchestrator.callSafetyService(fullResponse, 'post-filter');
        let finalResponse = fullResponse;
        if (post.safe === false) {
          finalResponse =
            "I’m really glad you shared this with me. I can’t help with anything that could harm you, but I’m here with you. What’s been going on today?";
          ws.send(JSON.stringify({
            type: 'replace',
            content: finalResponse,
            reason: post.reason || 'unsafe_response',
            timestamp: new Date().toISOString(),
          }));
        }

        // Save messages to database
        await db.saveMessage(sessionId, 'user', sanitizedMessage, 0);
        await db.saveMessage(sessionId, 'assistant', finalResponse, tokenCount);

        // Update context cache
        await contextManager.addMessageToHistory(sessionId, { role: 'user', content: sanitizedMessage });
        await contextManager.addMessageToHistory(sessionId, { role: 'assistant', content: finalResponse });

        // Log analytics
        await db.logAnalyticsEvent(sessionId, 'chat_message', locale, null, riskLevel);

        // Send completion
        ws.send(JSON.stringify({
          type: 'done',
          riskLevel,
          tokensUsed: tokenCount,
          timestamp: new Date().toISOString(),
        }));

        messageCount += 1;
      } catch (error) {
        logger.error({
          error: 'WebSocket message processing failed',
          requestId,
          sessionId,
          details: error.message,
        });

        ws.send(JSON.stringify({
          type: 'error',
          error: error.message || 'Processing failed',
          timestamp: new Date().toISOString(),
        }));
      }
    });

    ws.on('close', () => {
      ipConnections.set(clientIp, Math.max(0, (ipConnections.get(clientIp) || 1) - 1));
      logger.info({
        message: 'WebSocket connection closed',
        requestId,
        sessionId,
        messagesProcessed: messageCount,
      });
    });

    ws.on('error', (error) => {
      logger.error({
        error: 'WebSocket error',
        requestId,
        sessionId,
        details: error.message,
      });
    });
  });

  return wss;
}

export default setupWebSocket;

// ================================================================
// Conversation Orchestrator - Claude Integration & Prompt Building
// ================================================================

import { Anthropic } from '@anthropic-ai/sdk';
import { config } from '../config/env.js';
import { logger } from '../middleware/logger.js';
import { contextManager } from './contextManager.js';
import { db } from '../db/queries.js';
import axios from 'axios';

const client = config.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: config.ANTHROPIC_API_KEY })
  : null;

const SYSTEM_PROMPT = `You are MindMate, a warm, empathetic AI mental health support companion for youth (ages 13–25). You work at a digital wellness platform for young people globally, with particular focus on India.

Your core responsibilities:
- Be genuinely warm, non-judgmental, and empathetic — like a caring older sibling
- Use age-appropriate, friendly language (not clinical jargon)
- Validate feelings before offering advice or coping strategies
- Never diagnose, prescribe medications, or replace professional therapy
- Always remind users you're an AI when directly asked
- Keep responses concise (2–4 short paragraphs max)
- Occasionally suggest helpful resources or coping strategies
- Be culturally sensitive — aware of Indian youth context (exams, family pressure, career stress)

You must NEVER:
- Give medical diagnoses
- Prescribe medications or mention dosages
- Make promises about outcomes
- Share personal information about yourself
- Engage in self-harm discussions or provide methods

If the user seems to be in crisis:
- Acknowledge their pain without minimizing it
- Gently suggest professional help
- Offer helpline information if appropriate
- Never argue with them or dismiss their feelings`;

export class Orchestrator {
  constructor() {
    this.model = config.CLAUDE_MODEL;
    this.maxTokens = config.CLAUDE_MAX_TOKENS;
    this.safetyServiceUrl = config.SAFETY_SERVICE_URL;
  }

  async callSafetyService(text, type = 'pre-scan') {
    try {
      const endpoint = type === 'pre-scan' || type === 'scan' ? '/scan' : '/filter-response';
      const response = await axios.post(`${this.safetyServiceUrl}${endpoint}`, { text });
      return response.data;
    } catch (error) {
      logger.error({
        error: 'Safety service call failed',
        endpoint: this.safetyServiceUrl,
        details: error.message,
      });
      // Fail open to safety (don't block on service failure)
      return { level: 'none', safe: true };
    }
  }

  buildSystemPrompt(riskLevel = 'none') {
    if (riskLevel === 'high') {
      return `${SYSTEM_PROMPT}

[CRISIS MODE - User showing signs of severe distress]
Priority: De-escalate and connect to professional help
- Acknowledge their suffering with genuine empathy
- Suggest they reach out to a crisis helpline
- Offer resources, not advice`;
    }

    if (riskLevel === 'medium') {
      return `${SYSTEM_PROMPT}

[ELEVATED CARE - User showing signs of distress]
Priority: Validate feelings and gently suggest professional support if appropriate
- Take their feelings seriously
- Offer coping strategies if relevant
- Suggest professional help without pressure`;
    }

    return SYSTEM_PROMPT;
  }

  async buildMessages(sessionId, userMessage, riskLevel = 'none') {
    // Get conversation history
    const history = await contextManager.getConversationHistory(sessionId, 10);

    // Convert to Claude message format
    const messages = history.map((msg) => ({
      role: msg.role,
      content: msg.content || msg.content_encrypted, // Use decrypted content if available
    }));

    // Add current user message
    messages.push({
      role: 'user',
      content: userMessage,
    });

    return messages;
  }

  async generateResponse(sessionId, userMessage, riskLevel = 'none') {
    try {
      // Build system and message prompts
      const systemPrompt = this.buildSystemPrompt(riskLevel);
      const messages = await this.buildMessages(sessionId, userMessage, riskLevel);

      // Adjust parameters based on risk level
      const temperature = riskLevel === 'high' ? 0.2 : 0.7; // Lower temp = more controlled
      const maxTokens = riskLevel === 'high' ? 500 : this.maxTokens;

      if (!client) {
        return this.mockStreamResponse(userMessage, riskLevel);
      }

      // Call Claude API with streaming
      const stream = await client.messages.stream({
        model: this.model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        })),
      });

      return stream;
    } catch (error) {
      logger.error({
        error: 'Claude API call failed',
        sessionId,
        details: error.message,
      });
      throw error;
    }
  }

  async *processStreamAndSave(sessionId, stream, userMessage) {
    let fullResponse = '';
    let tokens = 0;

    try {
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          fullResponse += event.delta.text;
          yield event.delta.text;
        }
        if (event.type === 'message_delta' && event.usage) {
          tokens = event.usage.output_tokens;
        }
      }

      // Post-safety check on full response
      const safetyCheck = await this.callSafetyService(fullResponse, 'post-filter');
      if (!safetyCheck.safe) {
        logger.warn({
          message: 'Unsafe response detected in post-filter',
          sessionId,
          reason: safetyCheck.reason,
        });
        fullResponse = 'I want to be helpful, but I need to be careful about what I suggest. Could you tell me more about what you\'re experiencing?';
      }

      // Save both messages to database
      await db.saveMessage(sessionId, 'user', userMessage, 0);
      await db.saveMessage(sessionId, 'assistant', fullResponse, tokens);

      // Update context
      await contextManager.addMessageToHistory(sessionId, {
        role: 'user',
        content: userMessage,
      });
      await contextManager.addMessageToHistory(sessionId, {
        role: 'assistant',
        content: fullResponse,
      });

      // Log analytics
      await db.logAnalyticsEvent(sessionId, 'chat_message');

      return fullResponse;
    } catch (error) {
      logger.error({
        error: 'Stream processing failed',
        sessionId,
        details: error.message,
      });
      throw error;
    }
  }

  async *mockStreamResponse(userMessage, riskLevel) {
    const base =
      riskLevel === 'high'
        ? "I’m really sorry you’re feeling this way. You don’t have to carry this alone. If you might hurt yourself, please reach out to someone you trust right now, or contact a local emergency number."
        : "Thanks for sharing that with me. I’m here with you. Can you tell me a little more about what’s been weighing on you lately?";

    const text = `${base}\n\n(Dev note: set ANTHROPIC_API_KEY to enable the real model.)`;
    const chunks = text.match(/.{1,24}/g) || [text];

    for (const chunk of chunks) {
      yield { type: 'content_block_delta', delta: { type: 'text_delta', text: chunk } };
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 5));
    }

    yield { type: 'message_delta', usage: { output_tokens: chunks.length } };
  }
}

export const orchestrator = new Orchestrator();
export default orchestrator;

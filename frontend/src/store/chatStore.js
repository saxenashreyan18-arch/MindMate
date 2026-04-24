import { create } from 'zustand';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_BASE = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';
const WS_URL = WS_BASE.endsWith('/ws/chat')
  ? WS_BASE
  : `${WS_BASE.replace(/\/$/, '')}/ws/chat`;

let ws = null;
let wsReady = null;
let wsReadyResolve = null;
let pendingSend = null;

export const useChatStore = create((set, get) => ({
  sessionId: null,
  token: null,
  messages: [],
  isLoading: false,
  isStreaming: false,
  error: null,
  isInitialized: false,
  wsStatus: 'disconnected', // disconnected | connecting | connected
  riskLevel: 'none',
  helplines: [],
  streamingAssistantId: null,

  initialize: async () => {
    try {
      set({ isLoading: true });
      const response = await axios.post(`${API_URL}/api/v1/auth/guest`, {
        locale: 'en',
      });

      set({
        sessionId: response.data.sessionId,
        token: response.data.token,
        isInitialized: true,
        isLoading: false,
      });

      await get().connectWebSocket();
    } catch (error) {
      set({
        error: 'Failed to initialize session',
        isLoading: false,
      });
    }
  },

  connectWebSocket: async () => {
    const { token } = get();
    if (!token) return;

    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    set({ wsStatus: 'connecting' });

    wsReady = new Promise((resolve) => {
      wsReadyResolve = resolve;
    });

    ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      ws.send(JSON.stringify({ token }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'auth_success') {
          set({ wsStatus: 'connected', sessionId: data.sessionId || get().sessionId });
          wsReadyResolve?.(true);
          return;
        }

        if (data.type === 'typing') {
          set({ isStreaming: true });
          return;
        }

        if (data.type === 'crisis_alert') {
          set({
            riskLevel: data.riskLevel || 'high',
            helplines: data.helplines || [],
          });
          return;
        }

        if (data.type === 'token') {
          const { streamingAssistantId } = get();
          if (!streamingAssistantId) return;

          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === streamingAssistantId ? { ...m, content: (m.content || '') + data.token, streaming: true } : m
            ),
          }));
          return;
        }

        if (data.type === 'replace') {
          const { streamingAssistantId } = get();
          if (!streamingAssistantId) return;

          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === streamingAssistantId ? { ...m, content: data.content || m.content, streaming: false } : m
            ),
          }));
          return;
        }

        if (data.type === 'done') {
          const { streamingAssistantId } = get();
          set((state) => ({
            riskLevel: data.riskLevel || state.riskLevel,
            isLoading: false,
            isStreaming: false,
            streamingAssistantId: null,
            messages: state.messages.map((m) =>
              m.id === streamingAssistantId ? { ...m, streaming: false } : m
            ),
          }));

          pendingSend?.resolve?.(data);
          pendingSend = null;
          return;
        }

        if (data.type === 'error') {
          set({ error: data.error || 'WebSocket error', isLoading: false, isStreaming: false });
          pendingSend?.reject?.(new Error(data.error || 'WebSocket error'));
          pendingSend = null;
          return;
        }
      } catch (e) {
        set({ error: 'Invalid message from server' });
      }
    };

    ws.onclose = () => {
      set({ wsStatus: 'disconnected', isStreaming: false });
      ws = null;
      wsReady = null;
      wsReadyResolve = null;
    };

    ws.onerror = () => {
      set({ wsStatus: 'disconnected', error: 'WebSocket connection error' });
    };

    // Wait for auth_success (or timeout), but don’t hard-fail initialization
    try {
      await Promise.race([
        wsReady,
        new Promise((_, reject) => setTimeout(() => reject(new Error('ws_timeout')), 5000)),
      ]);
    } catch {
      set({ wsStatus: 'disconnected' });
    }
  },

  disconnectWebSocket: () => {
    if (ws) ws.close();
    ws = null;
    wsReady = null;
    wsReadyResolve = null;
    set({ wsStatus: 'disconnected' });
  },

  addMessage: (message) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },

  setIsLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  clearMessages: () => set({ messages: [] }),

  sendMessage: async (text) => {
    const state = get();
    if (!state.token || !state.sessionId) {
      set({ error: 'Not authenticated' });
      return;
    }

    // Prefer WebSocket streaming when connected.
    if (ws && ws.readyState === WebSocket.OPEN && state.wsStatus === 'connected') {
      if (state.isStreaming || state.isLoading) return;

      const userId = `${Date.now()}-u-${Math.random().toString(36).slice(2, 8)}`;
      const assistantId = `${Date.now()}-a-${Math.random().toString(36).slice(2, 8)}`;

      set((s) => ({
        isLoading: true,
        error: null,
        streamingAssistantId: assistantId,
        messages: [
          ...s.messages,
          { id: userId, role: 'user', content: text },
          { id: assistantId, role: 'assistant', content: '', streaming: true },
        ],
      }));

      return new Promise((resolve, reject) => {
        pendingSend = { resolve, reject };
        ws.send(JSON.stringify({ message: text, locale: 'en' }));
      });
    }

    // REST fallback (no streaming)
    set({ isLoading: true, error: null });
    const userId = `${Date.now()}-u-${Math.random().toString(36).slice(2, 8)}`;
    set((s) => ({ messages: [...s.messages, { id: userId, role: 'user', content: text }] }));

    try {
      const response = await axios.post(
        `${API_URL}/api/v1/chat/message`,
        { message: text },
        {
          headers: {
            Authorization: `Bearer ${state.token}`,
          },
        }
      );

      // Add assistant message
      const assistantId = `${Date.now()}-a-${Math.random().toString(36).slice(2, 8)}`;
      set((s) => ({
        messages: [
          ...s.messages,
          { id: assistantId, role: 'assistant', content: response.data.response },
        ],
        isLoading: false,
        riskLevel: response.data.riskLevel || s.riskLevel,
      }));

      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to send message',
        isLoading: false,
      });
    }
  },
}));

export default useChatStore;

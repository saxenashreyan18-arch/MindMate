// ================================================================
// MindMate API Gateway - Main Entry Point
// ================================================================
// Orchestrates all services, handles routing, manages WebSocket

import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import 'express-async-errors';

import { config } from './config/env.js';
import { logger } from './middleware/logger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authMiddleware } from './middleware/auth.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';

// Routes
import authRoutes from './routes/auth.routes.js';
import chatRoutes from './routes/chat.routes.js';
import moodRoutes from './routes/mood.routes.js';
import resourceRoutes from './routes/resource.routes.js';
import healthRoutes from './routes/health.routes.js';

// Services
import { setupWebSocket } from './ws/chatSocket.js';

// ================================================================
// Initialize Express App
// ================================================================
const app = express();
const server = createServer(app);

// ================================================================
// MIDDLEWARE: Security & Parsing
// ================================================================
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
    },
  },
}));

app.use(express.json({ limit: '50kb' }));
app.use(express.urlencoded({ limit: '50kb', extended: true }));

// CORS
app.use(cors({
  origin: config.ALLOWED_ORIGINS || ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ================================================================
// MIDDLEWARE: Logging & Request Tracking
// ================================================================
app.use((req, res, next) => {
  req.id = req.headers['x-request-id'] || `${Date.now()}-${Math.random()}`;
  req.startTime = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - req.startTime;
    logger.info({
      requestId: req.id,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration_ms: duration,
      ip: req.ip,
    });
  });

  next();
});

// ================================================================
// MIDDLEWARE: Rate Limiting
// ================================================================
app.use(rateLimitMiddleware);

// ================================================================
// ROUTES
// ================================================================

// Health Check (before auth)
app.use('/health', healthRoutes);
app.get('/metrics', (req, res) => {
  res.json({ message: 'Prometheus metrics endpoint (TODO)' });
});

// API v1 Routes
const apiV1 = express.Router();

// Auth routes (no auth required)
apiV1.use('/auth', authRoutes);

// Protected routes (auth required)
apiV1.use(authMiddleware);
apiV1.use('/chat', chatRoutes);
apiV1.use('/mood', moodRoutes);
apiV1.use('/resources', resourceRoutes);

app.use('/api/v1', apiV1);

// ================================================================
// WEBSOCKET SETUP
// ================================================================
const wss = new WebSocketServer({ server, path: '/ws/chat' });
setupWebSocket(wss);

// ================================================================
// ERROR HANDLING
// ================================================================
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
    requestId: req.id,
  });
});

app.use(errorHandler);

// ================================================================
// START SERVER
// ================================================================
const PORT = config.PORT || 3000;

server.listen(PORT, () => {
  logger.info({
    message: 'MindMate API Gateway started',
    port: PORT,
    environment: config.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info({ message: 'SIGTERM received, shutting down gracefully' });
  server.close(() => {
    logger.info({ message: 'Server closed' });
    process.exit(0);
  });

  setTimeout(() => {
    logger.error({ message: 'Could not close connections in time, forcefully shutting down' });
    process.exit(1);
  }, 30000);
});

export { app, server };

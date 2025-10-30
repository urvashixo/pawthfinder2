import express from 'express';
import { errorHandler, requestLogger, rateLimiter, validateRequest } from './middleware';
import { createApiRouter } from './routes';

export function createApp(): express.Application {
  const app = express();

  // Basic middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Request logging middleware
  app.use(requestLogger);

  // Rate limiting middleware
  app.use(rateLimiter);

  // API routes
  app.use('/api', createApiRouter());

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Error handling middleware (must be last)
  app.use(errorHandler);

  return app;
}

// Devvit server integration
export function setupDevvitServer() {
  const app = createApp();
  
  // Note: Devvit configuration will be handled in the main entry point
  // This allows for better testing and separation of concerns
  
  return app;
}
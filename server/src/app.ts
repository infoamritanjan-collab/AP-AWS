import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { AIClient } from './ai/index.js';
import { envConfig } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createApiRouter } from './routes/index.js';

export interface CreateAppOptions {
  db: DatabaseSync;
  ai: AIClient;
  enableRateLimit?: boolean;
  serveClient?: boolean;
}

export function createApp(options: CreateAppOptions): Express {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: envConfig.clientOrigin,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/api',
    createApiRouter(options.db, options.ai, {
      enableRateLimit: options.enableRateLimit,
    })
  );

  // Unknown /api routes return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API endpoint not found.',
      },
    });
  });

  if (options.serveClient) {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const clientDist = path.resolve(__dirname, '../../client/dist');
    if (fs.existsSync(clientDist)) {
      app.use(express.static(clientDist));
      app.get('/{*path}', (_req, res) => {
        res.sendFile(path.join(clientDist, 'index.html'));
      });
    }
  }

  app.use(errorHandler);
  return app;
}

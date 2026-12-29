import cors from 'cors';
import express from 'express';
import { config } from './config/env.js';
import { getPool } from './db/pool.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createReadingsRouter } from './routes/readingsRoutes.js';
import { createReportsRouter } from './routes/reportsRoutes.js';
import { getTodayDateString } from './utils/dates.js';

export function createApp({
  pool = getPool(),
  getToday = getTodayDateString,
  clientOrigin = config.clientOrigin,
} = {}) {
  const app = express();

  const allowedOrigins = clientOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'sweety-api' });
  });

  app.use('/api/auth', createAuthRouter({ pool }));
  app.use('/api/readings', createReadingsRouter({ pool, getToday }));
  app.use('/api/reports', createReportsRouter({ pool, getToday }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

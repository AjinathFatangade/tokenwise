import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { pathToFileURL } from 'node:url';
import { getEnv } from './config/env.js';
import apiRoutes from './routes/apiRoutes.js';
import { getReportMetaPage } from './controllers/reportController.js';
import { generalApiLimiter } from './middleware/rateLimiters.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  const env = getEnv();

  app.set('trust proxy', 1);

  const allowedOrigins = env.frontendUrl
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow server-to-server, curl, or same-origin requests with no Origin header
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        const err = new Error('Origin not allowed by CORS policy');
        err.status = 403;
        return callback(err);
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Server-rendered social metadata route (Open Graph + Twitter/X card)
  app.get('/report/:publicId', getReportMetaPage);

  // Rate-limited REST API
  app.use('/api', generalApiLimiter, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const env = getEnv();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`TokenWise API running on http://localhost:${env.port}`);
  });
}

export default createApp;

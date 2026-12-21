import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { pathToFileURL } from 'node:url';

dotenv.config();

export function createApp() {
  const app = express();

  const allowedOrigin = process.env.FRONTEND_URL || 'http://localhost:5173';

  app.use(helmet());
  app.use(
    cors({
      origin: allowedOrigin,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'TokenWise API is running',
    });
  });

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: 'Route not found',
    });
  });

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const message =
      process.env.NODE_ENV === 'production' && status === 500
        ? 'Internal server error'
        : err.message || 'Internal server error';

    res.status(status).json({
      success: false,
      message,
    });
  });

  return app;
}

const PORT = Number(process.env.PORT) || 5000;
const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const app = createApp();
  app.listen(PORT, () => {
    console.log(`TokenWise API running on http://localhost:${PORT}`);
  });
}

export default createApp;

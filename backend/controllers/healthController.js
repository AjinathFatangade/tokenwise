import { getServiceStatus } from '../config/env.js';
import { pingDatabase } from '../database/db.js';

export async function getHealth(_req, res) {
  const db = await pingDatabase();
  const status = getServiceStatus();

  res.status(200).json({
    success: true,
    message: 'TokenWise API is running',
    timestamp: new Date().toISOString(),
    services: {
      database: db.connected ? 'connected' : db.configured ? 'error' : 'not_configured',
      aiExtraction: status.aiConfigured ? 'configured' : 'not_configured',
      email: status.emailConfigured ? 'configured' : 'not_configured',
      dailyAiBudgetUsd: status.dailyAiBudgetUsd,
    },
  });
}

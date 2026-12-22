import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized, safe environment configuration reader.
 * Never logs or exposes secret values.
 */
export function getEnv() {
  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    backendUrl: process.env.BACKEND_URL || `http://localhost:${Number(process.env.PORT) || 5000}`,
    databaseUrl: process.env.DATABASE_URL || '',
    llmProvider: (process.env.LLM_PROVIDER || 'openai').toLowerCase(),
    llmApiKey: process.env.LLM_API_KEY || '',
    llmModel: process.env.LLM_MODEL || '',
    llmBaseUrl: process.env.LLM_BASE_URL || '',
    dailyAiBudgetUsd: Number(process.env.DAILY_AI_BUDGET_USD || process.env.DAILY_LLM_CAP_USD || 5),
    aiRequestTimeoutMs: Number(process.env.AI_REQUEST_TIMEOUT_MS) || 15000,
    resendApiKey: process.env.RESEND_API_KEY || '',
    emailFrom: process.env.EMAIL_FROM || process.env.RESEND_FROM_EMAIL || '',
  };
}

export function getServiceStatus() {
  const env = getEnv();
  return {
    databaseConfigured: Boolean(env.databaseUrl),
    aiConfigured: Boolean(env.llmApiKey),
    emailConfigured: Boolean(env.resendApiKey && env.emailFrom),
    dailyAiBudgetUsd: Number.isFinite(env.dailyAiBudgetUsd) ? env.dailyAiBudgetUsd : 5,
  };
}

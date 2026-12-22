import pg from 'pg';
import { getEnv } from '../config/env.js';

const { Pool } = pg;

let pool = null;

/**
 * Check whether a PostgreSQL connection string is configured.
 */
export function isDatabaseConfigured() {
  return Boolean(getEnv().databaseUrl);
}

/**
 * Lazily initialize and return the singleton pg Pool for Neon PostgreSQL.
 * Uses SSL in production or when connecting to Neon hosts.
 */
export function getPool() {
  const { databaseUrl, nodeEnv } = getEnv();
  if (!databaseUrl) {
    const err = new Error('Database is not configured. Set DATABASE_URL in backend/.env.');
    err.status = 503;
    err.code = 'DATABASE_NOT_CONFIGURED';
    throw err;
  }

  if (!pool) {
    const needsSsl =
      nodeEnv === 'production' ||
      databaseUrl.includes('neon.tech') ||
      databaseUrl.includes('sslmode=require');

    pool = new Pool({
      connectionString: databaseUrl,
      ssl: needsSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });

    pool.on('error', (err) => {
      // Log safe error message without exposing connection string or secrets
      console.error('Unexpected PostgreSQL pool error:', err.message);
    });
  }

  return pool;
}

/**
 * Execute a parameterized SQL query safely.
 */
export async function query(text, params = []) {
  const activePool = getPool();
  return activePool.query(text, params);
}

/**
 * Execute multiple queries inside a single ACID database transaction.
 */
export async function withTransaction(callback) {
  const activePool = getPool();
  const client = await activePool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Safe health check against PostgreSQL. Never throws.
 */
export async function pingDatabase() {
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false };
  }
  try {
    await query('SELECT 1 AS ok');
    return { configured: true, connected: true };
  } catch (err) {
    return { configured: true, connected: false, error: err.message };
  }
}

/**
 * Allow graceful shutdown or test pool reset.
 */
export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

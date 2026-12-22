import { getEnv } from '../config/env.js';
import { isDatabaseConfigured, withTransaction } from '../database/db.js';

/**
 * Conservative upper-bound reservation per AI extraction call (USD).
 * Prevents concurrent requests from bursting past the $5/day cap before
 * actual token usage settles.
 */
export const MAX_ESTIMATED_COST_PER_CALL_USD = 0.02;

// In-memory fallback ledger used ONLY when DATABASE_URL is not configured
// (e.g. local development without Neon credentials). Production uses PostgreSQL.
const memoryLedger = new Map();

function todayUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Atomically reserve budget before calling an external LLM API.
 * Uses a PostgreSQL transaction with row-level locking (`ON CONFLICT ... DO UPDATE`
 * guarded by a WHERE condition) so concurrent requests cannot exceed DAILY_AI_BUDGET_USD.
 */
export async function reserveDailyAiBudget(estimatedUsd = MAX_ESTIMATED_COST_PER_CALL_USD) {
  const { dailyAiBudgetUsd } = getEnv();
  const cap = Number.isFinite(dailyAiBudgetUsd) && dailyAiBudgetUsd > 0 ? dailyAiBudgetUsd : 5;
  const usageDate = todayUtcDate();

  if (!isDatabaseConfigured()) {
    const current = memoryLedger.get(usageDate) || { reserved: 0, actual: 0, count: 0 };
    if (current.reserved + current.actual + estimatedUsd > cap) {
      return {
        allowed: false,
        storage: 'memory',
        usageDate,
        capUsd: cap,
        spentOrReservedUsd: Number((current.reserved + current.actual).toFixed(4)),
      };
    }
    current.reserved += estimatedUsd;
    current.count += 1;
    memoryLedger.set(usageDate, current);
    return {
      allowed: true,
      storage: 'memory',
      usageDate,
      reservedUsd: estimatedUsd,
      capUsd: cap,
    };
  }

  return withTransaction(async (client) => {
    // Ensure today's row exists
    await client.query(
      `INSERT INTO usage_limits (usage_date, reserved_amount, actual_amount, request_count)
       VALUES ($1, 0, 0, 0)
       ON CONFLICT (usage_date) DO NOTHING`,
      [usageDate]
    );

    // Atomic conditional update: only succeeds if reserved + actual + estimate <= cap
    const result = await client.query(
      `UPDATE usage_limits
       SET reserved_amount = reserved_amount + $2,
           request_count = request_count + 1,
           updated_at = NOW()
       WHERE usage_date = $1
         AND (reserved_amount + actual_amount + $2) <= $3
       RETURNING reserved_amount, actual_amount, request_count`,
      [usageDate, estimatedUsd, cap]
    );

    if (result.rowCount === 0) {
      const current = await client.query(
        `SELECT reserved_amount, actual_amount FROM usage_limits WHERE usage_date = $1`,
        [usageDate]
      );
      const row = current.rows[0] || { reserved_amount: 0, actual_amount: 0 };
      return {
        allowed: false,
        storage: 'postgres',
        usageDate,
        capUsd: cap,
        spentOrReservedUsd: Number(
          (Number(row.reserved_amount) + Number(row.actual_amount)).toFixed(4)
        ),
      };
    }

    return {
      allowed: true,
      storage: 'postgres',
      usageDate,
      reservedUsd: estimatedUsd,
      capUsd: cap,
    };
  });
}

/**
 * Reconcile a prior reservation with actual spend once the LLM call finishes (or fails with $0).
 */
export async function settleDailyAiBudget({ usageDate, reservedUsd, actualUsd = 0, storage }) {
  const safeReserved = Math.max(0, Number(reservedUsd) || 0);
  const safeActual = Math.max(0, Number(actualUsd) || 0);

  if (storage === 'memory' || !isDatabaseConfigured()) {
    const current = memoryLedger.get(usageDate);
    if (current) {
      current.reserved = Math.max(0, current.reserved - safeReserved);
      current.actual += safeActual;
      memoryLedger.set(usageDate, current);
    }
    return;
  }

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE usage_limits
       SET reserved_amount = GREATEST(0, reserved_amount - $2),
           actual_amount = actual_amount + $3,
           updated_at = NOW()
       WHERE usage_date = $1`,
      [usageDate, safeReserved, safeActual]
    );
  });
}

export function resetMemoryBudgetForTests() {
  memoryLedger.clear();
}

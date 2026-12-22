import { query, withTransaction } from '../database/db.js';
import { generatePublicId } from '../utils/ids.js';

/**
 * Strip any potentially private fields so public endpoints NEVER expose
 * email addresses, company names, roles, spend bands, or internal UUIDs.
 */
export function toPublicReportProjection(row) {
  if (!row) return null;

  const data = row.report_data || {};

  return {
    publicId: row.public_id,
    title: row.title,
    currentCost: Number(row.current_cost),
    optimizedCost: Number(row.optimized_cost),
    monthlySavings: Number(row.monthly_savings),
    annualSavings: Number(row.annual_savings),
    savingsPercentage: Number(row.savings_percentage),
    includeCommittedCapacity: Boolean(row.include_committed_capacity),
    createdAt: row.created_at,
    summary: data.summary || null,
    strategyTotals: data.strategyTotals || null,
    doubleCountingCheck: data.doubleCountingCheck || null,
    strategySeries: data.strategySeries || [],
    recommendations: data.recommendations || [],
    cta: data.cta || null,
    workloads: (data.workloads || []).map((w) => ({
      name: w.name,
      provider: w.provider,
      providerName: w.providerName,
      currentModel: w.currentModel,
      currentModelDisplay: w.currentModelDisplay,
      currentTier: w.currentTier,
      recommendedModel: w.recommendedModel,
      recommendedModelDisplay: w.recommendedModelDisplay,
      recommendedTier: w.recommendedTier,
      taskType: w.taskType,
      qualityRequirement: w.qualityRequirement,
      requestsPerMonth: w.requestsPerMonth,
      inputTokens: w.inputTokens,
      outputTokens: w.outputTokens,
      repeatedPrefixShare: w.repeatedPrefixShare,
      batchEligibleShare: w.batchEligibleShare,
      monthlyInputTokens: w.monthlyInputTokens,
      monthlyOutputTokens: w.monthlyOutputTokens,
      currentMonthlyCost: w.currentMonthlyCost,
      optimizedMonthlyCost: w.optimizedMonthlyCost,
      monthlySavings: w.monthlySavings,
      annualSavings: w.annualSavings,
      savingsPercentage: w.savingsPercentage,
      appliedStrategies: w.appliedStrategies || [],
      sequentialBreakdown: w.sequentialBreakdown || null,
      notes: w.notes || null,
    })),
    methodology: data.methodology || null,
  };
}

/**
 * Save a deterministic analysis report and its normalized workloads atomically.
 */
export async function saveReport({ title, workloads, analysis }) {
  const publicId = generatePublicId();

  return withTransaction(async (client) => {
    const insertReport = await client.query(
      `INSERT INTO reports (
         public_id,
         title,
         current_cost,
         optimized_cost,
         monthly_savings,
         annual_savings,
         savings_percentage,
         include_committed_capacity,
         report_data
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING public_id, title, current_cost, optimized_cost, monthly_savings, annual_savings, savings_percentage, include_committed_capacity, report_data, created_at`,
      [
        publicId,
        title,
        analysis.summary.currentMonthlyCost,
        analysis.summary.optimizedMonthlyCost,
        analysis.summary.monthlySavings,
        analysis.summary.annualSavings,
        analysis.summary.savingsPercentage,
        Boolean(analysis.options?.includeCommittedCapacity),
        JSON.stringify(analysis),
      ]
    );

    const savedReport = insertReport.rows[0];

    // Retrieve internal UUID inside transaction only to link normalized workloads
    const idLookup = await client.query(`SELECT id FROM reports WHERE public_id = $1`, [publicId]);
    const internalId = idLookup.rows[0].id;

    for (const w of workloads) {
      await client.query(
        `INSERT INTO workloads (
           report_id, name, provider, model, requests_per_month,
           input_tokens, output_tokens, task_type, quality_requirement,
           repeated_prefix_share, batch_eligible_share
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          internalId,
          w.name || 'Untitled workload',
          w.provider,
          w.model,
          Math.round(w.requestsPerMonth),
          Math.round(w.inputTokens),
          Math.round(w.outputTokens),
          w.taskType,
          w.qualityRequirement,
          w.repeatedPrefixShare,
          w.batchEligibleShare,
        ]
      );
    }

    return toPublicReportProjection(savedReport);
  });
}

/**
 * Retrieve a public-safe report by its unguessable public_id.
 */
export async function getPublicReportById(publicId) {
  const result = await query(
    `SELECT public_id, title, current_cost, optimized_cost, monthly_savings,
            annual_savings, savings_percentage, include_committed_capacity,
            report_data, created_at
     FROM reports
     WHERE public_id = $1
     LIMIT 1`,
    [publicId]
  );

  if (result.rowCount === 0) return null;
  return toPublicReportProjection(result.rows[0]);
}

/**
 * Internal helper used only by lead/alert association on the backend.
 */
export async function findInternalReportByPublicId(publicId) {
  const result = await query(
    `SELECT id, public_id, title, current_cost, optimized_cost, monthly_savings, annual_savings, savings_percentage
     FROM reports
     WHERE public_id = $1
     LIMIT 1`,
    [publicId]
  );
  return result.rows[0] || null;
}

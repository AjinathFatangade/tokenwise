/**
 * TokenWise Deterministic Cost & Optimization Engine
 *
 * STRICT RULE:
 * All financial calculations run here in plain, unit-tested JavaScript.
 * No AI / LLM calls are ever made during pricing or savings calculation.
 *
 * DOUBLE-COUNTING PREVENTION:
 * Optimization levers execute in ONE strict sequential pipeline:
 *   Step 1: Quality-matched model downgrade (same provider preferred)
 *   Step 2: Prompt caching (applied ONLY to repeated prefix input tokens,
 *           with cache-read pricing & cache-write overhead)
 *   Step 3: Batch processing (applied ONLY to batch-eligible share of
 *           remaining spend after Steps 1 & 2)
 *   Step 4: Intelligent model routing (applied ONLY to the remaining
 *           real-time / non-batch share of Step 2 spend, routing a
 *           conservative percentage to a strictly cheaper lower-tier model)
 *   Step 5: Meterline committed capacity (optional flat 20% assignment
 *           assumption applied ONLY to remaining spend after Steps 1–4)
 */

import { getAvailableModels, getModelPricing, TIER_RANK } from '../config/pricingCatalogue.js';

export const COMMITTED_CAPACITY_RATE = 0.2;
export const DEFAULT_CACHE_HIT_RATE = 0.85;
export const HIGH_SAVINGS_CTA_THRESHOLD_USD = 1000;
export const LOW_SAVINGS_THRESHOLD_USD = 50;

const COMPLEX_TASKS = new Set(['code_generation', 'complex_reasoning']);
const SIMPLE_TASKS = new Set(['classification', 'extraction', 'summarization']);

/**
 * Round safely to 4 decimal places for internal accounting, or 2 for display.
 */
export function round4(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10000) / 10000;
}

export function round2(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

/**
 * Determine the minimum acceptable model tier rank for a task + quality pair.
 * 1 = small, 2 = mid, 3 = flagship
 */
export function getMinimumTierRank(taskType, qualityRequirement) {
  if (qualityRequirement === 'critical') return 3;
  if (qualityRequirement === 'high') {
    if (COMPLEX_TASKS.has(taskType)) return 3;
    return SIMPLE_TASKS.has(taskType) ? 2 : 2;
  }
  if (qualityRequirement === 'medium') {
    if (COMPLEX_TASKS.has(taskType)) return 2;
    return SIMPLE_TASKS.has(taskType) ? 1 : 2;
  }
  // low quality requirement
  return COMPLEX_TASKS.has(taskType) ? 2 : 1;
}

/**
 * Calculate raw monthly cost for a model and token volumes.
 */
export function calculateBaseCost(modelPricing, requestsPerMonth, inputTokens, outputTokens) {
  const safeRequests = Number(requestsPerMonth) > 0 ? Number(requestsPerMonth) : 0;
  const safeInput = Number(inputTokens) >= 0 ? Number(inputTokens) : 0;
  const safeOutput = Number(outputTokens) >= 0 ? Number(outputTokens) : 0;

  const monthlyInputTokens = safeRequests * safeInput;
  const monthlyOutputTokens = safeRequests * safeOutput;

  const inputCost = (monthlyInputTokens / 1_000_000) * modelPricing.inputPricePerMillion;
  const outputCost = (monthlyOutputTokens / 1_000_000) * modelPricing.outputPricePerMillion;
  const totalCost = inputCost + outputCost;

  return {
    monthlyInputTokens,
    monthlyOutputTokens,
    inputCost: round4(inputCost),
    outputCost: round4(outputCost),
    totalCost: round4(totalCost),
  };
}

/**
 * Select the lowest-cost quality-eligible model on the SAME provider (for Step 1 downgrade).
 * Also finds the lowest-cost quality-eligible cross-provider model purely as an informational note.
 */
export function findDowngradeCandidates(currentPricing, workload) {
  const minRank = getMinimumTierRank(workload.taskType, workload.qualityRequirement);

  // Critical quality workloads are pinned to the user's chosen model
  // to avoid introducing any unverified behavioral drift.
  if (workload.qualityRequirement === 'critical') {
    return {
      minTierRank: minRank,
      sameProviderBest: null,
      crossProviderBest: null,
    };
  }

  const currentCost = calculateBaseCost(
    currentPricing,
    workload.requestsPerMonth,
    workload.inputTokens,
    workload.outputTokens
  ).totalCost;

  const eligibleAll = getAvailableModels().filter((candidate) => {
    const rank = TIER_RANK[candidate.tier] || 1;
    if (rank < minRank) return false;
    if (candidate.contextWindow && workload.inputTokens > candidate.contextWindow) return false;
    return true;
  });

  const scored = eligibleAll
    .map((candidate) => {
      const candidateCost = calculateBaseCost(
        candidate,
        workload.requestsPerMonth,
        workload.inputTokens,
        workload.outputTokens
      ).totalCost;
      return { pricing: candidate, cost: candidateCost };
    })
    .sort((a, b) => a.cost - b.cost);

  const sameProviderBest =
    scored.find(
      (item) => item.pricing.provider === currentPricing.provider && item.cost < currentCost
    ) || null;

  const crossProviderBest =
    scored.find(
      (item) => item.pricing.provider !== currentPricing.provider && item.cost < currentCost
    ) || null;

  return {
    minTierRank: minRank,
    sameProviderBest,
    crossProviderBest,
  };
}

/**
 * Find the cheapest strictly lower-tier model on the same provider for Step 4 routing.
 */
function findRoutingTarget(activePricing, workload) {
  if (workload.qualityRequirement === 'critical') return null;
  const activeRank = TIER_RANK[activePricing.tier] || 1;
  if (activeRank <= 1) return null; // Already on small tier

  const activeCost = calculateBaseCost(
    activePricing,
    workload.requestsPerMonth,
    workload.inputTokens,
    workload.outputTokens
  ).totalCost;

  const candidates = getAvailableModels()
    .filter((m) => {
      if (m.provider !== activePricing.provider) return false;
      const rank = TIER_RANK[m.tier] || 1;
      if (rank >= activeRank) return false;
      if (m.contextWindow && workload.inputTokens > m.contextWindow) return false;
      return true;
    })
    .map((m) => ({
      pricing: m,
      cost: calculateBaseCost(
        m,
        workload.requestsPerMonth,
        workload.inputTokens,
        workload.outputTokens
      ).totalCost,
    }))
    .filter((item) => item.cost < activeCost)
    .sort((a, b) => a.cost - b.cost);

  return candidates[0] || null;
}

/**
 * Determine conservative share of real-time requests safe to route to a cheaper tier.
 */
function getRoutedFraction(taskType, qualityRequirement) {
  if (qualityRequirement === 'critical') return 0;
  if (qualityRequirement === 'high') {
    return COMPLEX_TASKS.has(taskType) ? 0.15 : 0.25;
  }
  if (qualityRequirement === 'medium') {
    return COMPLEX_TASKS.has(taskType) ? 0.25 : 0.35;
  }
  return 0.4;
}

/**
 * Calculate prompt caching savings strictly on eligible repeated prefix input tokens.
 */
export function calculateCachingSavings(
  modelPricing,
  monthlyInputTokens,
  avgInputTokensPerRequest,
  repeatedPrefixShare,
  hitRate = DEFAULT_CACHE_HIT_RATE
) {
  if (
    !modelPricing.supportsCaching ||
    modelPricing.cachedInputPricePerMillion === null ||
    monthlyInputTokens <= 0 ||
    repeatedPrefixShare <= 0
  ) {
    return {
      eligible: false,
      savings: 0,
      reason: !modelPricing.supportsCaching
        ? `${modelPricing.displayName} does not have a verified prompt caching rate.`
        : repeatedPrefixShare <= 0
          ? 'No repeated prompt prefix specified (0%).'
          : 'No input tokens to cache.',
    };
  }

  const minTokens = modelPricing.minCacheTokens || 0;
  if (avgInputTokensPerRequest < minTokens) {
    return {
      eligible: false,
      savings: 0,
      reason: `Average input (${avgInputTokensPerRequest} tokens) is below the minimum cache threshold (${minTokens} tokens) for ${modelPricing.displayName}.`,
    };
  }

  const repeatedFraction = Math.min(100, Math.max(0, repeatedPrefixShare)) / 100;
  const eligibleTokens = monthlyInputTokens * repeatedFraction;
  const hitTokens = eligibleTokens * hitRate;
  const missOrWriteTokens = eligibleTokens * (1 - hitRate);

  const baselineEligibleCost =
    (eligibleTokens / 1_000_000) * modelPricing.inputPricePerMillion;

  const writeMultiplier = modelPricing.cacheWriteMultiplier || 1;
  const cachedEligibleCost =
    (hitTokens / 1_000_000) * modelPricing.cachedInputPricePerMillion +
    (missOrWriteTokens / 1_000_000) * modelPricing.inputPricePerMillion * writeMultiplier;

  const rawSavings = Math.max(0, baselineEligibleCost - cachedEligibleCost);

  return {
    eligible: rawSavings > 0,
    savings: round4(rawSavings),
    eligibleTokens: Math.round(eligibleTokens),
    hitRatePercent: Math.round(hitRate * 100),
    reason:
      rawSavings > 0
        ? `Applies ${Math.round(hitRate * 100)}% warm-cache hit rate to ${Math.round(repeatedPrefixShare)}% repeated prefix input tokens using verified rate $${modelPricing.cachedInputPricePerMillion}/1M (write multiplier ${writeMultiplier}x).`
        : 'Cache write overhead offsets read savings at the assumed hit rate.',
  };
}

/**
 * Analyze a single workload through the strict sequential pipeline AND
 * also calculate standalone (independent) savings for educational comparison.
 */
export function analyzeSingleWorkload(workload, options = {}) {
  const includeCommittedCapacity = options.includeCommittedCapacity !== false;

  const currentPricing = getModelPricing(workload.provider, workload.model);
  if (!currentPricing || !currentPricing.pricingAvailable) {
    throw new Error(
      `Verified pricing is unavailable for ${workload.provider}/${workload.model}.`
    );
  }

  // ── Baseline ──────────────────────────────────────────────────────────────
  const base = calculateBaseCost(
    currentPricing,
    workload.requestsPerMonth,
    workload.inputTokens,
    workload.outputTokens
  );

  // ── Step 1: Quality-matched model downgrade ───────────────────────────────
  const { minTierRank, sameProviderBest, crossProviderBest } = findDowngradeCandidates(
    currentPricing,
    workload
  );

  const activePricing = sameProviderBest ? sameProviderBest.pricing : currentPricing;
  const step1Base = sameProviderBest
    ? calculateBaseCost(
        activePricing,
        workload.requestsPerMonth,
        workload.inputTokens,
        workload.outputTokens
      )
    : base;

  const downgradeSavings = round4(Math.max(0, base.totalCost - step1Base.totalCost));
  const step1Cost = round4(base.totalCost - downgradeSavings);

  // ── Step 2: Prompt caching (on activeModel's remaining input tokens) ──────
  const cachingResult = calculateCachingSavings(
    activePricing,
    step1Base.monthlyInputTokens,
    workload.inputTokens,
    workload.repeatedPrefixShare
  );
  const cachingSavings = round4(Math.min(step1Base.inputCost, cachingResult.savings));
  const step2Cost = round4(Math.max(0, step1Cost - cachingSavings));

  // ── Step 3: Batch processing (on batch-eligible share of Step 2 spend) ────
  const batchFraction = Math.min(100, Math.max(0, workload.batchEligibleShare)) / 100;
  let batchSavings = 0;
  let batchNote = 'No batch-eligible share specified (0%).';

  if (batchFraction > 0) {
    if (activePricing.supportsBatch && activePricing.batchDiscount) {
      batchSavings = round4(step2Cost * batchFraction * activePricing.batchDiscount);
      batchNote = `Applies ${Math.round(activePricing.batchDiscount * 100)}% Batch API discount strictly to the ${Math.round(batchFraction * 100)}% asynchronous share of remaining spend.`;
    } else {
      batchNote = `${activePricing.displayName} does not have a verified Batch API discount tier.`;
    }
  }
  const step3Cost = round4(Math.max(0, step2Cost - batchSavings));

  // ── Step 4: Intelligent model routing (on remaining real-time share) ──────
  const routingTarget = findRoutingTarget(activePricing, workload);
  const realTimeFraction = 1 - batchFraction;
  const routedFraction = getRoutedFraction(workload.taskType, workload.qualityRequirement);
  let routingSavings = 0;
  let routingNote = 'Already on the lowest suitable tier or critical quality forbids routing.';

  if (routingTarget && realTimeFraction > 0 && routedFraction > 0) {
    const activeTotalForRatio = step1Base.totalCost;
    if (activeTotalForRatio > 0) {
      const unitReductionRatio = Math.max(0, 1 - routingTarget.cost / activeTotalForRatio);
      const realTimeRemainingCost = step2Cost * realTimeFraction;
      routingSavings = round4(realTimeRemainingCost * routedFraction * unitReductionRatio);
      routingNote = `Routes an assumed ${Math.round(routedFraction * 100)}% of real-time (${Math.round(realTimeFraction * 100)}% non-batch) traffic from ${activePricing.displayName} to ${routingTarget.pricing.displayName}.`;
    }
  } else if (realTimeFraction === 0) {
    routingNote = '100% of requests are batch-eligible; real-time routing is not applied.';
  }
  const step4Cost = round4(Math.max(0, step3Cost - routingSavings));

  // ── Step 5: Meterline Committed Capacity (20% flat assignment assumption) ─
  const committedCapacitySavings = includeCommittedCapacity
    ? round4(step4Cost * COMMITTED_CAPACITY_RATE)
    : 0;
  const finalOptimizedCost = round4(Math.max(0, step4Cost - committedCapacitySavings));

  const totalMonthlySavings = round4(base.totalCost - finalOptimizedCost);
  const savingsPercentage =
    base.totalCost > 0 ? round2((totalMonthlySavings / base.totalCost) * 100) : 0;

  // ── Standalone (non-sequenced) comparisons against baseline for clarity ───
  const standaloneCaching = calculateCachingSavings(
    currentPricing,
    base.monthlyInputTokens,
    workload.inputTokens,
    workload.repeatedPrefixShare
  ).savings;
  const standaloneBatch =
    batchFraction > 0 && currentPricing.supportsBatch && currentPricing.batchDiscount
      ? round4(base.totalCost * batchFraction * currentPricing.batchDiscount)
      : 0;
  const standaloneRoutingTarget = findRoutingTarget(currentPricing, workload);
  const standaloneRouting =
    standaloneRoutingTarget && base.totalCost > 0 && routedFraction > 0
      ? round4(
          base.totalCost *
            routedFraction *
            Math.max(0, 1 - standaloneRoutingTarget.cost / base.totalCost)
        )
      : 0;
  const standaloneCommitted = includeCommittedCapacity
    ? round4(base.totalCost * COMMITTED_CAPACITY_RATE)
    : 0;

  const appliedStrategies = [];
  if (downgradeSavings > 0) appliedStrategies.push('model_downgrade');
  if (cachingSavings > 0) appliedStrategies.push('prompt_caching');
  if (batchSavings > 0) appliedStrategies.push('batch_processing');
  if (routingSavings > 0) appliedStrategies.push('model_routing');
  if (committedCapacitySavings > 0) appliedStrategies.push('committed_capacity');

  return {
    id: workload.id || null,
    name: workload.name || 'Untitled workload',
    provider: workload.provider,
    providerName: currentPricing.providerName,
    currentModel: workload.model,
    currentModelDisplay: currentPricing.displayName,
    currentTier: currentPricing.tier,
    recommendedModel: activePricing.model,
    recommendedModelDisplay: activePricing.displayName,
    recommendedTier: activePricing.tier,
    minTierRankRequired: minTierRank,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    requestsPerMonth: workload.requestsPerMonth,
    inputTokens: workload.inputTokens,
    outputTokens: workload.outputTokens,
    repeatedPrefixShare: workload.repeatedPrefixShare,
    batchEligibleShare: workload.batchEligibleShare,
    monthlyInputTokens: base.monthlyInputTokens,
    monthlyOutputTokens: base.monthlyOutputTokens,
    currentInputCost: round2(base.inputCost),
    currentOutputCost: round2(base.outputCost),
    currentMonthlyCost: round4(base.totalCost),
    optimizedMonthlyCost: finalOptimizedCost,
    monthlySavings: totalMonthlySavings,
    annualSavings: round4(totalMonthlySavings * 12),
    savingsPercentage,
    appliedStrategies,
    pricingMeta: {
      inputPricePerMillion: currentPricing.inputPricePerMillion,
      outputPricePerMillion: currentPricing.outputPricePerMillion,
      sourceUrl: currentPricing.sourceUrl,
      lastVerified: currentPricing.lastVerified,
    },
    crossProviderAlternative: crossProviderBest
      ? {
          provider: crossProviderBest.pricing.provider,
          providerName: crossProviderBest.pricing.providerName,
          model: crossProviderBest.pricing.model,
          displayName: crossProviderBest.pricing.displayName,
          estimatedBaseCost: round2(crossProviderBest.cost),
          potentialExtraVsSameProvider: round2(
            Math.max(0, step1Base.totalCost - crossProviderBest.cost)
          ),
        }
      : null,
    routingTarget: routingTarget
      ? {
          model: routingTarget.pricing.model,
          displayName: routingTarget.pricing.displayName,
          routedSharePercent: Math.round(routedFraction * 100),
        }
      : null,
    sequentialBreakdown: {
      baseline: round4(base.totalCost),
      modelDowngradeSavings: downgradeSavings,
      afterModelDowngrade: step1Cost,
      promptCachingSavings: cachingSavings,
      afterPromptCaching: step2Cost,
      batchProcessingSavings: batchSavings,
      afterBatchProcessing: step3Cost,
      modelRoutingSavings: routingSavings,
      afterModelRouting: step4Cost,
      committedCapacitySavings,
      finalOptimized: finalOptimizedCost,
    },
    standaloneScenarios: {
      modelDowngrade: downgradeSavings,
      promptCaching: round4(Math.min(base.inputCost, standaloneCaching)),
      batchProcessing: standaloneBatch,
      modelRouting: standaloneRouting,
      committedCapacity: standaloneCommitted,
      naiveSumWarning: round4(
        downgradeSavings +
          Math.min(base.inputCost, standaloneCaching) +
          standaloneBatch +
          standaloneRouting +
          standaloneCommitted
      ),
    },
    notes: {
      downgrade: sameProviderBest
        ? `Same-provider downgrade from ${currentPricing.displayName} to ${sameProviderBest.pricing.displayName} meets your "${workload.qualityRequirement}" quality requirement.`
        : 'Already on the lowest-cost quality-eligible model for this provider.',
      caching: cachingResult.reason,
      batch: batchNote,
      routing: routingNote,
      committedCapacity: includeCommittedCapacity
        ? 'Applies a flat 20% Meterline committed-capacity assignment assumption to remaining spend after Steps 1–4. Not a verified live commercial offer.'
        : 'Excluded from this calculation scenario.',
    },
  };
}

/**
 * Build top 3 actionable recommendations ranked by actual sequenced savings.
 */
function buildRecommendations(strategyTotals, workloadResults, includeCommittedCapacity) {
  const catalog = [
    {
      id: 'model_downgrade',
      title: 'Right-Size Models to Match Quality Tier',
      savings: strategyTotals.modelDowngrade,
      description:
        'Move eligible workloads to lower-cost models from the same provider that still satisfy your stated quality requirement.',
      explanation: (() => {
        const downgraded = workloadResults.filter((w) => w.sequentialBreakdown.modelDowngradeSavings > 0);
        if (downgraded.length === 0) {
          return 'Your workloads are already on the lowest-cost eligible tier within their current providers.';
        }
        return downgraded
          .slice(0, 3)
          .map((w) => `${w.name}: ${w.currentModelDisplay} → ${w.recommendedModelDisplay}`)
          .join('; ');
      })(),
      qualityConsiderations:
        'Models are filtered by minimum tier for each task type and quality setting. Validate on a golden evaluation set before switching production traffic.',
      assumptions:
        'Prefers same-provider models to minimize SDK/compliance changes. Cross-provider options are shown separately as informational notes.',
    },
    {
      id: 'prompt_caching',
      title: 'Enable Prompt Caching on Repeated Prefixes',
      savings: strategyTotals.promptCaching,
      description:
        'Cache repeated system instructions, tool schemas, and RAG context prefixes so recurring input tokens are billed at discounted cache-read rates.',
      explanation:
        'Calculated strictly on input tokens exceeding provider minimum cache thresholds (1,024 tokens) using verified cache-read prices and any cache-write multipliers.',
      qualityConsiderations:
        'Identical prompt semantics and outputs; zero quality degradation when cache keys are properly ordered (static content first, dynamic content last).',
      assumptions:
        'Assumes 85% steady-state cache hit rate on your stated repeated-prefix share and excludes hourly storage fees (e.g., Gemini explicit cache storage).',
    },
    {
      id: 'batch_processing',
      title: 'Shift Async Workloads to Batch APIs',
      savings: strategyTotals.batchProcessing,
      description:
        'Process non-urgent jobs (evals, nightly summaries, backfills, offline classification) via provider Batch APIs for 50% lower token rates.',
      explanation:
        'Applies verified Batch API discounts strictly to the batch-eligible request percentage of spend remaining after model downgrade and caching.',
      qualityConsiderations:
        'Identical model outputs; trade-off is latency (typical turnaround up to 24 hours).',
      assumptions:
        'Assumes eligible requests can tolerate asynchronous completion within provider SLA windows. Only applied to providers with verified batch tiers.',
    },
    {
      id: 'model_routing',
      title: 'Add Intelligent Traffic Routing',
      savings: strategyTotals.modelRouting,
      description:
        'Classify incoming real-time requests and send straightforward queries to smaller models while keeping complex requests on your primary tier.',
      explanation:
        'Applies only to the remaining non-batch, real-time share of workloads that are still on flagship or mid-tier models after Step 1 downgrade.',
      qualityConsiderations:
        'Requires confidence thresholds and automatic escalation/fallback to the larger model when output quality checks fail.',
      assumptions:
        'Assumes 15%–40% of real-time requests can route to a smaller same-provider tier depending on task type and quality setting. Classifier overhead is assumed negligible.',
    },
  ];

  if (includeCommittedCapacity) {
    catalog.push({
      id: 'committed_capacity',
      title: 'Evaluate Committed-Capacity Pricing (Scenario)',
      savings: strategyTotals.committedCapacity,
      description:
        'Model the impact of an illustrative 20% committed-capacity discount applied strictly to post-optimization monthly spend.',
      explanation:
        'Represents the assignment’s 20% committed-capacity scenario after engineering optimizations (downgrades, caching, batch, routing) are already applied.',
      qualityConsiderations:
        'No change to model behavior or latency; introduces volume-commitment contract risk if traffic drops.',
      assumptions:
        'Flat 20% Meterline assignment assumption—NOT an independently verified live commercial offer. Negotiate actual terms directly with Meterline or your cloud provider.',
    });
  }

  return catalog
    .filter((rec) => rec.savings > 0)
    .sort((a, b) => b.savings - a.savings)
    .slice(0, 3)
    .map((rec, index) => ({
      rank: index + 1,
      id: rec.id,
      title: rec.title,
      description: rec.description,
      estimatedMonthlySavings: round2(rec.savings),
      estimatedAnnualSavings: round2(rec.savings * 12),
      explanation: rec.explanation,
      qualityConsiderations: rec.qualityConsiderations,
      assumptions: rec.assumptions,
    }));
}

/**
 * Full deterministic analysis across one or more validated workloads.
 */
export function analyzeWorkloads(workloads, options = {}) {
  const includeCommittedCapacity = options.includeCommittedCapacity !== false;

  const workloadResults = workloads.map((w) =>
    analyzeSingleWorkload(w, { includeCommittedCapacity })
  );

  const currentMonthlyCost = round4(
    workloadResults.reduce((sum, w) => sum + w.currentMonthlyCost, 0)
  );
  const optimizedMonthlyCost = round4(
    workloadResults.reduce((sum, w) => sum + w.optimizedMonthlyCost, 0)
  );
  const monthlySavings = round4(currentMonthlyCost - optimizedMonthlyCost);
  const annualSavings = round4(monthlySavings * 12);
  const savingsPercentage =
    currentMonthlyCost > 0 ? round2((monthlySavings / currentMonthlyCost) * 100) : 0;

  const strategyTotals = {
    modelDowngrade: round4(
      workloadResults.reduce((s, w) => s + w.sequentialBreakdown.modelDowngradeSavings, 0)
    ),
    promptCaching: round4(
      workloadResults.reduce((s, w) => s + w.sequentialBreakdown.promptCachingSavings, 0)
    ),
    batchProcessing: round4(
      workloadResults.reduce((s, w) => s + w.sequentialBreakdown.batchProcessingSavings, 0)
    ),
    modelRouting: round4(
      workloadResults.reduce((s, w) => s + w.sequentialBreakdown.modelRoutingSavings, 0)
    ),
    committedCapacity: round4(
      workloadResults.reduce((s, w) => s + w.sequentialBreakdown.committedCapacitySavings, 0)
    ),
  };

  const standaloneTotals = {
    modelDowngrade: round4(
      workloadResults.reduce((s, w) => s + w.standaloneScenarios.modelDowngrade, 0)
    ),
    promptCaching: round4(
      workloadResults.reduce((s, w) => s + w.standaloneScenarios.promptCaching, 0)
    ),
    batchProcessing: round4(
      workloadResults.reduce((s, w) => s + w.standaloneScenarios.batchProcessing, 0)
    ),
    modelRouting: round4(
      workloadResults.reduce((s, w) => s + w.standaloneScenarios.modelRouting, 0)
    ),
    committedCapacity: round4(
      workloadResults.reduce((s, w) => s + w.standaloneScenarios.committedCapacity, 0)
    ),
  };
  const naiveSumOfStandalone = round4(
    standaloneTotals.modelDowngrade +
      standaloneTotals.promptCaching +
      standaloneTotals.batchProcessing +
      standaloneTotals.modelRouting +
      standaloneTotals.committedCapacity
  );
  const doubleCountingPrevented = round4(Math.max(0, naiveSumOfStandalone - monthlySavings));

  const strategySeries = [
    {
      key: 'model_downgrade',
      label: 'Model Downgrade',
      sequentialSavings: round2(strategyTotals.modelDowngrade),
      standaloneSavings: round2(standaloneTotals.modelDowngrade),
      remainingAfter: round2(currentMonthlyCost - strategyTotals.modelDowngrade),
    },
    {
      key: 'prompt_caching',
      label: 'Prompt Caching',
      sequentialSavings: round2(strategyTotals.promptCaching),
      standaloneSavings: round2(standaloneTotals.promptCaching),
      remainingAfter: round2(
        currentMonthlyCost - strategyTotals.modelDowngrade - strategyTotals.promptCaching
      ),
    },
    {
      key: 'batch_processing',
      label: 'Batch Processing',
      sequentialSavings: round2(strategyTotals.batchProcessing),
      standaloneSavings: round2(standaloneTotals.batchProcessing),
      remainingAfter: round2(
        currentMonthlyCost -
          strategyTotals.modelDowngrade -
          strategyTotals.promptCaching -
          strategyTotals.batchProcessing
      ),
    },
    {
      key: 'model_routing',
      label: 'Model Routing',
      sequentialSavings: round2(strategyTotals.modelRouting),
      standaloneSavings: round2(standaloneTotals.modelRouting),
      remainingAfter: round2(
        currentMonthlyCost -
          strategyTotals.modelDowngrade -
          strategyTotals.promptCaching -
          strategyTotals.batchProcessing -
          strategyTotals.modelRouting
      ),
    },
  ];

  if (includeCommittedCapacity) {
    strategySeries.push({
      key: 'committed_capacity',
      label: 'Committed Capacity (20%*)',
      sequentialSavings: round2(strategyTotals.committedCapacity),
      standaloneSavings: round2(standaloneTotals.committedCapacity),
      remainingAfter: round2(optimizedMonthlyCost),
    });
  }

  const recommendations = buildRecommendations(
    strategyTotals,
    workloadResults,
    includeCommittedCapacity
  );

  // Conditional CTA type driven strictly by real calculated monthly savings
  let ctaType = 'standard';
  let ctaMessage =
    'Save your report to share these deterministic findings with your team or revisit them later.';
  if (monthlySavings > HIGH_SAVINGS_CTA_THRESHOLD_USD) {
    ctaType = 'high_savings_consultation';
    ctaMessage =
      'With over $1,000/month in estimated savings, a tailored Meterline architecture review can help validate model quality, caching, and capacity commitments safely.';
  } else if (monthlySavings < LOW_SAVINGS_THRESHOLD_USD) {
    ctaType = 'already_efficient';
    ctaMessage =
      'Your current LLM setup already appears relatively efficient. You may benefit more from monitoring future pricing changes than making major changes today.';
  }

  return {
    calculatedAt: new Date().toISOString(),
    options: {
      includeCommittedCapacity,
    },
    summary: {
      currentMonthlyCost: round2(currentMonthlyCost),
      optimizedMonthlyCost: round2(optimizedMonthlyCost),
      monthlySavings: round2(monthlySavings),
      annualSavings: round2(annualSavings),
      savingsPercentage,
      workloadCount: workloadResults.length,
      totalMonthlyInputTokens: workloadResults.reduce((s, w) => s + w.monthlyInputTokens, 0),
      totalMonthlyOutputTokens: workloadResults.reduce((s, w) => s + w.monthlyOutputTokens, 0),
    },
    strategyTotals: {
      modelDowngrade: round2(strategyTotals.modelDowngrade),
      promptCaching: round2(strategyTotals.promptCaching),
      batchProcessing: round2(strategyTotals.batchProcessing),
      modelRouting: round2(strategyTotals.modelRouting),
      committedCapacity: round2(strategyTotals.committedCapacity),
    },
    doubleCountingCheck: {
      naiveSumOfStandalone: round2(naiveSumOfStandalone),
      trueSequentialSavings: round2(monthlySavings),
      doubleCountingPrevented: round2(doubleCountingPrevented),
    },
    strategySeries,
    recommendations,
    cta: {
      type: ctaType,
      message: ctaMessage,
      thresholds: {
        highSavingsMonthlyUsd: HIGH_SAVINGS_CTA_THRESHOLD_USD,
        lowSavingsMonthlyUsd: LOW_SAVINGS_THRESHOLD_USD,
      },
    },
    workloads: workloadResults.map((w) => ({
      ...w,
      currentMonthlyCost: round2(w.currentMonthlyCost),
      optimizedMonthlyCost: round2(w.optimizedMonthlyCost),
      monthlySavings: round2(w.monthlySavings),
      annualSavings: round2(w.annualSavings),
      sequentialBreakdown: {
        baseline: round2(w.sequentialBreakdown.baseline),
        modelDowngradeSavings: round2(w.sequentialBreakdown.modelDowngradeSavings),
        afterModelDowngrade: round2(w.sequentialBreakdown.afterModelDowngrade),
        promptCachingSavings: round2(w.sequentialBreakdown.promptCachingSavings),
        afterPromptCaching: round2(w.sequentialBreakdown.afterPromptCaching),
        batchProcessingSavings: round2(w.sequentialBreakdown.batchProcessingSavings),
        afterBatchProcessing: round2(w.sequentialBreakdown.afterBatchProcessing),
        modelRoutingSavings: round2(w.sequentialBreakdown.modelRoutingSavings),
        afterModelRouting: round2(w.sequentialBreakdown.afterModelRouting),
        committedCapacitySavings: round2(w.sequentialBreakdown.committedCapacitySavings),
        finalOptimized: round2(w.sequentialBreakdown.finalOptimized),
      },
    })),
    methodology: {
      calculationType: 'deterministic_sequential',
      aiUsedForPricing: false,
      order: [
        '1. Quality-matched model downgrade (same provider preferred)',
        '2. Prompt caching (repeated prefix input tokens, 85% hit rate assumption)',
        '3. Batch processing (batch-eligible share of remaining spend)',
        '4. Intelligent model routing (conservative % of remaining real-time requests)',
        includeCommittedCapacity
          ? '5. Committed capacity (flat 20% Meterline assignment assumption)'
          : '5. Committed capacity (excluded)',
      ],
      disclaimers: [
        'All prices come from the verified pricing catalogue with official provider URLs.',
        'Committed-capacity 20% discount is a flat Meterline assignment assumption, not a verified live commercial offer.',
        'Explicit cache storage fees (e.g., Gemini hourly storage) and cross-provider migration costs are excluded.',
      ],
    },
  };
}

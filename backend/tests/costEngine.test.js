import { describe, expect, it } from 'vitest';
import { getModelPricing } from '../config/pricingCatalogue.js';
import {
  analyzeSingleWorkload,
  analyzeWorkloads,
  calculateBaseCost,
  calculateCachingSavings,
} from '../services/costEngine.js';

describe('Deterministic Cost Engine', () => {
  it('calculates exact monthly input-token cost', () => {
    const gpt4o = getModelPricing('openai', 'gpt-4o');
    // 100,000 req * 2,000 input tokens = 200M tokens * $2.50 / 1M = $500.00
    const res = calculateBaseCost(gpt4o, 100_000, 2_000, 0);
    expect(res.monthlyInputTokens).toBe(200_000_000);
    expect(res.inputCost).toBeCloseTo(500, 2);
  });

  it('calculates exact monthly output-token cost', () => {
    const gpt4o = getModelPricing('openai', 'gpt-4o');
    // 100,000 req * 500 output tokens = 50M tokens * $10.00 / 1M = $500.00
    const res = calculateBaseCost(gpt4o, 100_000, 0, 500);
    expect(res.monthlyOutputTokens).toBe(50_000_000);
    expect(res.outputCost).toBeCloseTo(500, 2);
  });

  it('calculates exact total monthly cost and annual savings', () => {
    const analysis = analyzeWorkloads([
      {
        name: 'Support Bot',
        provider: 'openai',
        model: 'gpt-4o',
        requestsPerMonth: 100_000,
        inputTokens: 2_000,
        outputTokens: 500,
        taskType: 'customer_support',
        qualityRequirement: 'medium',
        repeatedPrefixShare: 60,
        batchEligibleShare: 30,
      },
    ]);

    expect(analysis.summary.currentMonthlyCost).toBeCloseTo(1000, 2);
    expect(analysis.summary.monthlySavings).toBeCloseTo(
      analysis.summary.currentMonthlyCost - analysis.summary.optimizedMonthlyCost,
      2
    );
    expect(analysis.summary.annualSavings).toBeCloseTo(
      analysis.summary.monthlySavings * 12,
      1
    );
  });

  it('prevents double-counting across sequential optimization levers', () => {
    const wl = {
      name: 'High Volume Flagship',
      provider: 'openai',
      model: 'gpt-4o',
      requestsPerMonth: 200_000,
      inputTokens: 3_000,
      outputTokens: 600,
      taskType: 'customer_support',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 70,
      batchEligibleShare: 50,
    };

    const single = analyzeSingleWorkload(wl, { includeCommittedCapacity: true });
    const sb = single.sequentialBreakdown;

    const sumOfSequentialLevers =
      sb.modelDowngradeSavings +
      sb.promptCachingSavings +
      sb.batchProcessingSavings +
      sb.modelRoutingSavings +
      sb.committedCapacitySavings;

    // Exact accounting identity: baseline - sum(sequential levers) === finalOptimized
    expect(sb.baseline - sumOfSequentialLevers).toBeCloseTo(sb.finalOptimized, 2);
    // Final spend must never be negative
    expect(sb.finalOptimized).toBeGreaterThanOrEqual(0);
    // True sequential savings must NOT exceed naive sum of standalone discounts
    expect(single.monthlySavings).toBeLessThanOrEqual(
      single.standaloneScenarios.naiveSumWarning + 0.01
    );
  });

  it('respects minimum cache token threshold (no caching below 1,024 tokens)', () => {
    const gpt4o = getModelPricing('openai', 'gpt-4o');
    const result = calculateCachingSavings(gpt4o, 50_000_000, 500, 80);
    expect(result.eligible).toBe(false);
    expect(result.savings).toBe(0);
  });

  it('applies batch discount strictly to batch-eligible share and skips unsupported models', () => {
    // DeepSeek has no verified batch discount tier
    const deepseek = analyzeSingleWorkload(
      {
        name: 'DeepSeek Batch Test',
        provider: 'deepseek',
        model: 'deepseek-v4-pro',
        requestsPerMonth: 10_000,
        inputTokens: 1_500,
        outputTokens: 500,
        taskType: 'complex_reasoning',
        qualityRequirement: 'critical',
        repeatedPrefixShare: 0,
        batchEligibleShare: 100,
      },
      { includeCommittedCapacity: false }
    );
    expect(deepseek.sequentialBreakdown.batchProcessingSavings).toBe(0);

    // OpenAI supports 50% batch discount
    const openai = analyzeSingleWorkload(
      {
        name: 'OpenAI 40% Batch',
        provider: 'openai',
        model: 'gpt-4o',
        requestsPerMonth: 10_000,
        inputTokens: 1_000,
        outputTokens: 500,
        taskType: 'complex_reasoning',
        qualityRequirement: 'critical',
        repeatedPrefixShare: 0,
        batchEligibleShare: 40,
      },
      { includeCommittedCapacity: false }
    );
    // For critical quality, no downgrade & no routing apply; batch = 40% * 50% = 20% of baseline
    expect(openai.sequentialBreakdown.modelDowngradeSavings).toBe(0);
    expect(openai.sequentialBreakdown.modelRoutingSavings).toBe(0);
    expect(openai.sequentialBreakdown.batchProcessingSavings).toBeCloseTo(
      openai.sequentialBreakdown.afterPromptCaching * 0.4 * 0.5,
      2
    );
  });

  it('never downgrades or routes workloads marked critical quality', () => {
    const result = analyzeSingleWorkload(
      {
        name: 'Critical Code Audit',
        provider: 'anthropic',
        model: 'claude-opus-5-6',
        requestsPerMonth: 5_000,
        inputTokens: 2_000,
        outputTokens: 1_000,
        taskType: 'code_generation',
        qualityRequirement: 'critical',
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
      },
      { includeCommittedCapacity: false }
    );

    expect(result.sequentialBreakdown.modelDowngradeSavings).toBe(0);
    expect(result.sequentialBreakdown.modelRoutingSavings).toBe(0);
    expect(result.recommendedModel).toBe('claude-opus-5-6');
  });

  it('triggers committed capacity only when includeCommittedCapacity is true', () => {
    const wl = {
      name: 'Toggle Test',
      provider: 'google',
      model: 'gemini-2.5-pro',
      requestsPerMonth: 50_000,
      inputTokens: 2_000,
      outputTokens: 500,
      taskType: 'rag_qa',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 30,
      batchEligibleShare: 20,
    };

    const withCC = analyzeWorkloads([wl], { includeCommittedCapacity: true });
    const withoutCC = analyzeWorkloads([wl], { includeCommittedCapacity: false });

    expect(withCC.strategyTotals.committedCapacity).toBeGreaterThan(0);
    expect(withoutCC.strategyTotals.committedCapacity).toBe(0);
    expect(withCC.summary.optimizedMonthlyCost).toBeLessThan(
      withoutCC.summary.optimizedMonthlyCost
    );
  });

  it('returns high_savings_consultation CTA above $1,000/mo and already_efficient below $50/mo', () => {
    const bigSpend = analyzeWorkloads([
      {
        name: 'Large Traffic',
        provider: 'openai',
        model: 'gpt-4o',
        requestsPerMonth: 500_000,
        inputTokens: 2_000,
        outputTokens: 500,
        taskType: 'customer_support',
        qualityRequirement: 'medium',
        repeatedPrefixShare: 50,
        batchEligibleShare: 20,
      },
    ]);
    expect(bigSpend.summary.monthlySavings).toBeGreaterThan(1000);
    expect(bigSpend.cta.type).toBe('high_savings_consultation');

    const tinySpend = analyzeWorkloads(
      [
        {
          name: 'Tiny Optimized Traffic',
          provider: 'openai',
          model: 'gpt-4.1-nano',
          requestsPerMonth: 5_000,
          inputTokens: 500,
          outputTokens: 100,
          taskType: 'classification',
          qualityRequirement: 'low',
          repeatedPrefixShare: 0,
          batchEligibleShare: 0,
        },
      ],
      { includeCommittedCapacity: false }
    );
    expect(tinySpend.summary.monthlySavings).toBeLessThan(50);
    expect(tinySpend.cta.type).toBe('already_efficient');
  });

  it('safely handles zero input tokens when output tokens are positive', () => {
    const res = analyzeWorkloads([
      {
        name: 'Zero Input Edge',
        provider: 'openai',
        model: 'gpt-4o',
        requestsPerMonth: 1_000,
        inputTokens: 0,
        outputTokens: 200,
        taskType: 'other',
        qualityRequirement: 'low',
        repeatedPrefixShare: 50,
        batchEligibleShare: 0,
      },
    ]);
    expect(Number.isFinite(res.summary.currentMonthlyCost)).toBe(true);
    expect(res.strategyTotals.promptCaching).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';
import {
  aiExtractedWorkloadSchema,
  leadCaptureSchema,
  publicIdParamSchema,
  workloadSchema,
} from '../schemas/workloadSchemas.js';
import {
  parseJsonResponse,
  validateExtractedWorkload,
} from '../services/aiExtractionService.js';

describe('Zod & AI Extraction Validation', () => {
  it('accepts valid structured AI workload output', () => {
    const valid = {
      name: 'Support Assistant',
      provider: 'openai',
      model: 'gpt-4o',
      requestsPerMonth: 100000,
      inputTokens: 2000,
      outputTokens: 500,
      taskType: 'customer_support',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 60,
      batchEligibleShare: 0,
      inferredFields: ['qualityRequirement', 'batchEligibleShare'],
    };

    const parsed = aiExtractedWorkloadSchema.safeParse(valid);
    expect(parsed.success).toBe(true);

    const normalized = validateExtractedWorkload(valid);
    expect(normalized.requestsPerMonth).toBe(100000);
    expect(normalized.inferredFields).toContain('qualityRequirement');
  });

  it('rejects invalid structured AI output (missing fields or wrong types)', () => {
    const invalid = {
      requestsPerMonth: 'a lot',
      inputTokens: -500,
      taskType: 'invented_task',
      qualityRequirement: 'ultra',
      repeatedPrefixShare: 150,
    };

    const parsed = aiExtractedWorkloadSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
    expect(() => validateExtractedWorkload(invalid)).toThrow();
  });

  it('strips optional markdown code fences when parsing AI JSON', () => {
    const fenced = '```json\n{"requestsPerMonth": 50000, "inputTokens": 1000}\n```';
    const parsed = parseJsonResponse(fenced);
    expect(parsed.requestsPerMonth).toBe(50000);
    expect(parsed.inputTokens).toBe(1000);
  });

  it('flags missing provider/model as inferred when AI leaves them null', () => {
    const normalized = validateExtractedWorkload({
      provider: null,
      model: null,
      requestsPerMonth: 25000,
      inputTokens: 1500,
      outputTokens: 300,
      taskType: 'summarization',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 20,
      batchEligibleShare: 0,
      inferredFields: [],
    });

    expect(normalized.inferredFields).toContain('provider');
    expect(normalized.inferredFields).toContain('model');
  });

  it('rejects missing workload fields, negative tokens, and out-of-range percentages', () => {
    expect(workloadSchema.safeParse({}).success).toBe(false);

    const negTokens = workloadSchema.safeParse({
      provider: 'openai',
      model: 'gpt-4o',
      requestsPerMonth: 1000,
      inputTokens: -10,
      outputTokens: 200,
      taskType: 'other',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });
    expect(negTokens.success).toBe(false);

    const badPct = workloadSchema.safeParse({
      provider: 'openai',
      model: 'gpt-4o',
      requestsPerMonth: 1000,
      inputTokens: 500,
      outputTokens: 200,
      taskType: 'other',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 120,
      batchEligibleShare: -5,
    });
    expect(badPct.success).toBe(false);
  });

  it('rejects models with unavailable enterprise-only pricing', () => {
    const result = workloadSchema.safeParse({
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      requestsPerMonth: 10000,
      inputTokens: 1000,
      outputTokens: 300,
      taskType: 'customer_support',
      qualityRequirement: 'medium',
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid email addresses in lead capture', () => {
    const result = leadCaptureSchema.safeParse({
      publicId: 'AbCdEf1234567890',
      email: 'not-an-email',
    });
    expect(result.success).toBe(false);
  });

  it('rejects malformed or short public report IDs', () => {
    expect(publicIdParamSchema.safeParse('short').success).toBe(false);
    expect(publicIdParamSchema.safeParse('invalid/id?x=1').success).toBe(false);
    expect(publicIdParamSchema.safeParse('AbCdEf123456_-XyZ').success).toBe(true);
  });
});

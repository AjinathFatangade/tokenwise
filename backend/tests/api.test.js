import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../server.js';
import { toPublicReportProjection } from '../services/reportService.js';
import { renderReportMetaHtml } from '../utils/ogMeta.js';
import {
  reserveDailyAiBudget,
  resetMemoryBudgetForTests,
} from '../services/budgetService.js';

const app = createApp();

afterEach(() => {
  delete process.env.LLM_API_KEY;
  delete process.env.DATABASE_URL;
  delete process.env.DAILY_AI_BUDGET_USD;
  resetMemoryBudgetForTests();
});

describe('TokenWise REST API, Security & Privacy', () => {
  it('GET /api/health returns 200 with service configuration flags', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.services).toBeDefined();
    expect(res.headers['ratelimit-limit']).toBeDefined();
  });

  it('GET /api/catalog returns verified models and providers', async () => {
    const res = await request(app).get('/api/catalog');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.providers.length).toBeGreaterThanOrEqual(5);
    expect(res.body.data.models.length).toBeGreaterThanOrEqual(10);
  });

  it('POST /api/cost/analyze returns deterministic calculation for valid payload', async () => {
    const res = await request(app)
      .post('/api/cost/analyze')
      .send({
        workloads: [
          {
            name: 'API Test Workload',
            provider: 'openai',
            model: 'gpt-4o',
            requestsPerMonth: 100000,
            inputTokens: 2000,
            outputTokens: 500,
            taskType: 'customer_support',
            qualityRequirement: 'medium',
            repeatedPrefixShare: 60,
            batchEligibleShare: 30,
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary.currentMonthlyCost).toBeCloseTo(1000, 2);
    expect(res.body.data.methodology.aiUsedForPricing).toBe(false);
    expect(res.body.data.recommendations.length).toBeLessThanOrEqual(3);
  });

  it('POST /api/workloads/validate rejects invalid workloads with 400', async () => {
    const res = await request(app)
      .post('/api/workloads/validate')
      .send({
        workloads: [
          {
            provider: 'openai',
            model: 'gpt-4o',
            requestsPerMonth: -5,
            inputTokens: 2000,
            outputTokens: 500,
            taskType: 'customer_support',
            qualityRequirement: 'medium',
            repeatedPrefixShare: 150,
            batchEligibleShare: 0,
          },
        ],
      });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/ai/extract-workload falls back gracefully to manual when AI is unavailable', async () => {
    delete process.env.LLM_API_KEY;
    const res = await request(app)
      .post('/api/ai/extract-workload')
      .send({
        description:
          'We process 100,000 customer support requests per month on GPT-4o with 2,000 input tokens.',
      });

    expect(res.status).toBe(503);
    expect(res.body.code).toBe('AI_NOT_CONFIGURED');
    expect(res.body.fallbackToManual).toBe(true);
  });

  it('GET /api/reports/public/:publicId rejects invalid IDs with 400', async () => {
    const res = await request(app).get('/api/reports/public/bad');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/reports/public/:publicId returns 503 safely when database is not configured', async () => {
    delete process.env.DATABASE_URL;
    const res = await request(app).get('/api/reports/public/AbCdEf1234567890');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('DATABASE_NOT_CONFIGURED');
  });

  it('POST /api/leads rejects invalid email with 400', async () => {
    const res = await request(app).post('/api/leads').send({
      publicId: 'AbCdEf1234567890',
      email: 'bad-email',
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it('enforces strict privacy stripping on public report projections', () => {
    const dbRow = {
      id: 'secret-internal-uuid-1234',
      public_id: 'PubId_1234567890',
      title: 'Public Report',
      email: 'private@company.com',
      company_name: 'Secret Corp',
      current_cost: '1000.0000',
      optimized_cost: '400.0000',
      monthly_savings: '600.0000',
      annual_savings: '7200.0000',
      savings_percentage: '60.00',
      include_committed_capacity: true,
      created_at: '2026-12-22T00:00:00.000Z',
      report_data: {
        summary: { currentMonthlyCost: 1000, optimizedMonthlyCost: 400, monthlySavings: 600 },
        workloads: [],
      },
    };

    const projected = toPublicReportProjection(dbRow);
    expect(projected.publicId).toBe('PubId_1234567890');
    expect(projected.id).toBeUndefined();
    expect(projected.email).toBeUndefined();
    expect(projected.company_name).toBeUndefined();
  });

  it('renders Open Graph & Twitter metadata and escapes XSS characters', () => {
    const html = renderReportMetaHtml({
      publicReport: {
        publicId: 'PubId_1234567890',
        title: 'Acme <script>alert(1)</script> Audit',
        currentCost: 1000,
        monthlySavings: 600,
        annualSavings: 7200,
        savingsPercentage: 60,
      },
      frontendUrl: 'https://tokenwise.example.com',
      backendUrl: 'https://api.tokenwise.example.com',
    });

    expect(html).toContain('property="og:title"');
    expect(html).toContain('name="twitter:card"');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('enforces daily AI spend cap atomically across calls', async () => {
    process.env.DAILY_AI_BUDGET_USD = '0.03';
    delete process.env.DATABASE_URL;

    const first = await reserveDailyAiBudget(0.02);
    const second = await reserveDailyAiBudget(0.02);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(false);
  });
});

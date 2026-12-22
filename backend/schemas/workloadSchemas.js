import { z } from 'zod';
import { getModelPricing } from '../config/pricingCatalogue.js';

export const TASK_TYPES = [
  'customer_support',
  'classification',
  'extraction',
  'summarization',
  'rag_qa',
  'content_generation',
  'code_generation',
  'complex_reasoning',
  'other',
];

export const QUALITY_REQUIREMENTS = ['low', 'medium', 'high', 'critical'];

export const PROVIDER_IDS = ['openai', 'anthropic', 'google', 'mistral', 'deepseek', 'groq'];

export const SPEND_BANDS = [
  'under_500',
  '500_to_2000',
  '2000_to_10000',
  '10000_to_50000',
  'over_50000',
];

export const workloadSchema = z
  .object({
    id: z.string().max(64).optional(),
    name: z.string().trim().min(1, 'Workload name is required').max(120).optional().default('Untitled workload'),
    provider: z.enum(PROVIDER_IDS, {
      errorMap: () => ({ message: 'Please select a supported LLM provider.' }),
    }),
    model: z.string().trim().min(1, 'Please select a model.').max(80),
    requestsPerMonth: z.coerce
      .number({ invalid_type_error: 'Requests per month must be a number.' })
      .finite('Requests per month must be a finite number.')
      .positive('Requests per month must be greater than zero.')
      .max(1_000_000_000, 'Requests per month exceeds supported limit (1B).'),
    inputTokens: z.coerce
      .number({ invalid_type_error: 'Input tokens must be a number.' })
      .finite('Input tokens must be a finite number.')
      .min(0, 'Input tokens cannot be negative.')
      .max(1_000_000, 'Average input tokens per request cannot exceed 1,000,000.'),
    outputTokens: z.coerce
      .number({ invalid_type_error: 'Output tokens must be a number.' })
      .finite('Output tokens must be a finite number.')
      .min(0, 'Output tokens cannot be negative.')
      .max(200_000, 'Average output tokens per request cannot exceed 200,000.'),
    taskType: z.enum(TASK_TYPES, {
      errorMap: () => ({ message: 'Please select a valid task type.' }),
    }),
    qualityRequirement: z.enum(QUALITY_REQUIREMENTS, {
      errorMap: () => ({ message: 'Quality requirement must be low, medium, high, or critical.' }),
    }),
    repeatedPrefixShare: z.coerce
      .number({ invalid_type_error: 'Repeated prefix share must be a number.' })
      .finite()
      .min(0, 'Repeated prefix share must be between 0 and 100.')
      .max(100, 'Repeated prefix share must be between 0 and 100.'),
    batchEligibleShare: z.coerce
      .number({ invalid_type_error: 'Batch eligible share must be a number.' })
      .finite()
      .min(0, 'Batch eligible share must be between 0 and 100.')
      .max(100, 'Batch eligible share must be between 0 and 100.'),
  })
  .superRefine((data, ctx) => {
    const pricing = getModelPricing(data.provider, data.model);
    if (!pricing) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['model'],
        message: `Model "${data.model}" is not in the verified catalogue for provider "${data.provider}".`,
      });
    } else if (!pricing.pricingAvailable) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['model'],
        message: `Verified public pricing is unavailable for "${data.model}" (${pricing.notes}).`,
      });
    }
    if (data.inputTokens === 0 && data.outputTokens === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['inputTokens'],
        message: 'At least one of input tokens or output tokens must be greater than zero.',
      });
    }
  });

export const workloadsArraySchema = z.object({
  workloads: z
    .array(workloadSchema)
    .min(1, 'Add at least one workload to analyze.')
    .max(25, 'You can analyze up to 25 workloads per report.'),
});

export const analyzeRequestSchema = z.object({
  workloads: z
    .array(workloadSchema)
    .min(1, 'Add at least one workload to analyze.')
    .max(25, 'You can analyze up to 25 workloads per report.'),
  options: z
    .object({
      includeCommittedCapacity: z.boolean().optional().default(true),
    })
    .optional()
    .default({ includeCommittedCapacity: true }),
});

/**
 * Schema for validating structured JSON returned by the AI extraction LLM.
 * AI must ONLY extract workload attributes—never prices or cost calculations.
 */
export const aiExtractedWorkloadSchema = z.object({
  name: z.string().trim().min(1).max(120).optional().default('Extracted workload'),
  provider: z.enum(PROVIDER_IDS).nullable().optional(),
  model: z.string().trim().max(80).nullable().optional(),
  requestsPerMonth: z.number().finite().positive().max(1_000_000_000),
  inputTokens: z.number().finite().min(0).max(1_000_000),
  outputTokens: z.number().finite().min(0).max(200_000),
  taskType: z.enum(TASK_TYPES),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS),
  repeatedPrefixShare: z.number().finite().min(0).max(100),
  batchEligibleShare: z.number().finite().min(0).max(100),
  inferredFields: z.array(z.string().max(60)).max(15).optional().default([]),
  confidenceNotes: z.string().max(500).optional().default(''),
});

export const aiExtractRequestSchema = z.object({
  description: z
    .string({ required_error: 'Please enter a workload description.' })
    .trim()
    .min(15, 'Please provide at least 15 characters describing your LLM workload.')
    .max(3000, 'Description cannot exceed 3,000 characters.'),
});

export const createReportSchema = z.object({
  title: z.string().trim().min(1).max(160).optional().default('LLM Cost Optimization Report'),
  workloads: z.array(workloadSchema).min(1).max(25),
  options: z
    .object({
      includeCommittedCapacity: z.boolean().optional().default(true),
    })
    .optional()
    .default({ includeCommittedCapacity: true }),
});

export const leadCaptureSchema = z.object({
  publicId: z.string().trim().min(8).max(32).regex(/^[A-Za-z0-9_-]+$/, 'Invalid report identifier.'),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(254),
  companyName: z.string().trim().max(160).optional().or(z.literal('')),
  role: z.string().trim().max(120).optional().or(z.literal('')),
  spendBand: z.enum(SPEND_BANDS).optional().or(z.literal('')),
});

export const priceAlertSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(254),
  publicId: z
    .string()
    .trim()
    .min(8)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid report identifier.')
    .optional()
    .or(z.literal('')),
  providers: z.array(z.enum(PROVIDER_IDS)).max(6).optional().default([]),
});

export const publicIdParamSchema = z
  .string()
  .trim()
  .min(8)
  .max(32)
  .regex(/^[A-Za-z0-9_-]+$/, 'Invalid report ID format.');

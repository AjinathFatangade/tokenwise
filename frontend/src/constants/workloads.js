export const TASK_TYPES = [
  { value: 'customer_support', label: 'Customer Support' },
  { value: 'classification', label: 'Classification / Triage' },
  { value: 'extraction', label: 'Structured Extraction' },
  { value: 'summarization', label: 'Summarization' },
  { value: 'rag_qa', label: 'RAG / Knowledge Q&A' },
  { value: 'content_generation', label: 'Content Generation' },
  { value: 'code_generation', label: 'Code Generation' },
  { value: 'complex_reasoning', label: 'Complex Reasoning / Agents' },
  { value: 'other', label: 'Other' },
];

export const QUALITY_TIERS = [
  { value: 'low', label: 'Low', description: 'Speed & cost priority' },
  { value: 'medium', label: 'Medium', description: 'Balanced quality & cost' },
  { value: 'high', label: 'High', description: 'Strong accuracy required' },
  { value: 'critical', label: 'Critical', description: 'Zero tolerance for quality drop' },
];

export const SPEND_BANDS = [
  { value: 'under_500', label: 'Under $500 / mo' },
  { value: '500_to_2000', label: '$500 – $2,000 / mo' },
  { value: '2000_to_10000', label: '$2,000 – $10,000 / mo' },
  { value: '10000_to_50000', label: '$10,000 – $50,000 / mo' },
  { value: 'over_50000', label: 'Over $50,000 / mo' },
];

export const EXAMPLE_PROMPTS = [
  'Our company processes approximately 100,000 customer support requests per month. Each request consumes around 2,000 input tokens and 500 output tokens. We currently use GPT-4o. Approximately 60% of our prompts contain repeated instructions and 30% of requests can run asynchronously.',
  'We run 250,000 nightly document summarization jobs per month on Claude Sonnet 4.6, averaging 4,000 input tokens and 400 output tokens per job. About 40% is a shared system prompt, and 100% can run in batch mode.',
  'We have a coding assistant handling 40,000 requests/month on Gemini 2.5 Pro with 3,500 input tokens and 900 output tokens per request. Quality requirement is critical and 25% of prompts share repo instructions.',
];

export const STRATEGY_LABELS = {
  model_downgrade: 'Model Downgrade',
  prompt_caching: 'Prompt Caching',
  batch_processing: 'Batch API',
  model_routing: 'Model Routing',
  committed_capacity: 'Committed Capacity (20%*)',
};

export function createEmptyWorkload(defaultProvider = 'openai', defaultModel = 'gpt-4o') {
  return {
    id: `wl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: '',
    provider: defaultProvider,
    model: defaultModel,
    requestsPerMonth: 100000,
    inputTokens: 2000,
    outputTokens: 500,
    taskType: 'customer_support',
    qualityRequirement: 'medium',
    repeatedPrefixShare: 50,
    batchEligibleShare: 20,
  };
}

export function getTaskLabel(value) {
  return TASK_TYPES.find((t) => t.value === value)?.label || value;
}

export function getQualityLabel(value) {
  return QUALITY_TIERS.find((q) => q.value === value)?.label || value;
}

/**
 * Client-side mirrored validation for instant UX feedback.
 * The backend always re-validates every payload with Zod before calculating or saving.
 */
export function validateWorkloadForm(workload) {
  const errors = {};

  if (!workload.provider) {
    errors.provider = 'Select a provider.';
  }
  if (!workload.model) {
    errors.model = 'Select a model.';
  }

  const reqs = Number(workload.requestsPerMonth);
  if (!Number.isFinite(reqs) || reqs <= 0) {
    errors.requestsPerMonth = 'Requests per month must be greater than 0.';
  } else if (reqs > 1_000_000_000) {
    errors.requestsPerMonth = 'Cannot exceed 1,000,000,000 requests/month.';
  }

  const inputTokens = Number(workload.inputTokens);
  if (!Number.isFinite(inputTokens) || inputTokens < 0) {
    errors.inputTokens = 'Input tokens cannot be negative.';
  } else if (inputTokens > 1_000_000) {
    errors.inputTokens = 'Cannot exceed 1,000,000 input tokens/request.';
  }

  const outputTokens = Number(workload.outputTokens);
  if (!Number.isFinite(outputTokens) || outputTokens < 0) {
    errors.outputTokens = 'Output tokens cannot be negative.';
  } else if (outputTokens > 200_000) {
    errors.outputTokens = 'Cannot exceed 200,000 output tokens/request.';
  }

  if (inputTokens === 0 && outputTokens === 0) {
    errors.inputTokens = 'Either input or output tokens must be greater than 0.';
  }

  const prefix = Number(workload.repeatedPrefixShare);
  if (!Number.isFinite(prefix) || prefix < 0 || prefix > 100) {
    errors.repeatedPrefixShare = 'Must be between 0% and 100%.';
  }

  const batch = Number(workload.batchEligibleShare);
  if (!Number.isFinite(batch) || batch < 0 || batch > 100) {
    errors.batchEligibleShare = 'Must be between 0% and 100%.';
  }

  if (!workload.taskType) {
    errors.taskType = 'Select a task type.';
  }

  if (!workload.qualityRequirement) {
    errors.qualityRequirement = 'Select a quality requirement.';
  }

  return errors;
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

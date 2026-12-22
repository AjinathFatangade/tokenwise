import { getEnv } from '../config/env.js';
import { aiExtractedWorkloadSchema } from '../schemas/workloadSchemas.js';
import {
  MAX_ESTIMATED_COST_PER_CALL_USD,
  reserveDailyAiBudget,
  settleDailyAiBudget,
} from './budgetService.js';

export const SYSTEM_EXTRACTION_PROMPT = `You are a structured workload extraction assistant for TokenWise, an LLM cost analyzer.

Your ONLY job is to parse a user's plain-English description of an LLM workload into ONE strict JSON object.

STRICT RULES:
1. NEVER calculate costs, estimate dollar savings, or invent model prices.
2. Output ONLY valid JSON (no markdown fences, no commentary).
3. Required JSON keys:
   - "name": concise 2-5 word workload label (string)
   - "provider": one of ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] or null if unspecified
   - "model": exact catalogue model slug if clearly stated, else null
   - "requestsPerMonth": positive number (convert daily * 30, weekly * 4.33, annual / 12)
   - "inputTokens": non-negative number (average per request)
   - "outputTokens": non-negative number (average per request)
   - "taskType": one of ["customer_support", "classification", "extraction", "summarization", "rag_qa", "content_generation", "code_generation", "complex_reasoning", "other"]
   - "qualityRequirement": one of ["low", "medium", "high", "critical"]
   - "repeatedPrefixShare": number between 0 and 100
   - "batchEligibleShare": number between 0 and 100
   - "inferredFields": array of field names you inferred or defaulted because the user did not state them explicitly
   - "confidenceNotes": short 1-sentence note explaining key assumptions (max 240 chars)
4. If the user does not mention repeated prompts or batch eligibility, default them to 0 and include them in "inferredFields".
5. If quality requirement is not stated, infer a sensible default and include "qualityRequirement" in "inferredFields".`;

/**
 * Extract JSON safely from an LLM text response (strips optional markdown code fences).
 */
export function parseJsonResponse(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('AI provider returned an empty response.');
  }

  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  return JSON.parse(cleaned);
}

/**
 * Validate raw extracted object against Zod schema and normalize nulls.
 */
export function validateExtractedWorkload(rawObject) {
  const parsed = aiExtractedWorkloadSchema.safeParse(rawObject);
  if (!parsed.success) {
    const err = new Error('AI response did not match the required workload schema.');
    err.status = 502;
    err.code = 'AI_SCHEMA_VALIDATION_FAILED';
    err.fallbackToManual = true;
    err.details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw err;
  }

  const data = parsed.data;
  const inferred = new Set(data.inferredFields || []);

  if (!data.provider) {
    inferred.add('provider');
  }
  if (!data.model) {
    inferred.add('model');
  }

  return {
    ...data,
    provider: data.provider || 'openai',
    model: data.model || 'gpt-4o',
    inferredFields: Array.from(inferred),
  };
}

async function callConfiguredLlmProvider(description, env) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.aiRequestTimeoutMs);

  try {
    const provider = env.llmProvider;

    if (provider === 'gemini') {
      const model = env.llmModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': env.llmApiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_EXTRACTION_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: description }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`Gemini API returned status ${res.status}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      const tokensIn = data?.usageMetadata?.promptTokenCount || 0;
      const tokensOut = data?.usageMetadata?.candidatesTokenCount || 0;
      return {
        rawText: text,
        estimatedCostUsd: (tokensIn / 1_000_000) * 0.3 + (tokensOut / 1_000_000) * 2.5,
      };
    }

    if (provider === 'anthropic') {
      const model = env.llmModel || 'claude-haiku-5-5';
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.llmApiKey,
          'anthropic-version': '2023-06-01',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          max_tokens: 600,
          temperature: 0,
          system: SYSTEM_EXTRACTION_PROMPT,
          messages: [{ role: 'user', content: description }],
        }),
      });

      if (!res.ok) {
        throw new Error(`Anthropic API returned status ${res.status}`);
      }
      const data = await res.json();
      const text = data?.content?.[0]?.text;
      const tokensIn = data?.usage?.input_tokens || 0;
      const tokensOut = data?.usage?.output_tokens || 0;
      return {
        rawText: text,
        estimatedCostUsd: (tokensIn / 1_000_000) * 0.5 + (tokensOut / 1_000_000) * 2.5,
      };
    }

    // Default: OpenAI or OpenAI-compatible Chat Completions endpoint
    const baseUrl = (env.llmBaseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = env.llmModel || 'gpt-4o-mini';

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.llmApiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_EXTRACTION_PROMPT },
          { role: 'user', content: description },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`LLM API returned status ${res.status}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    const tokensIn = data?.usage?.prompt_tokens || 0;
    const tokensOut = data?.usage?.completion_tokens || 0;
    return {
      rawText: text,
      // Conservative accounting rate for gpt-4o-mini / equivalent
      estimatedCostUsd: (tokensIn / 1_000_000) * 0.5 + (tokensOut / 1_000_000) * 1.5,
    };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Full AI extraction orchestration:
 * 1. Verify LLM API key is configured (else clean 503 with manual fallback flag).
 * 2. Atomically reserve budget against daily $5 cap.
 * 3. Call configured provider with timeout.
 * 4. Parse JSON & strictly validate with Zod.
 * 5. Settle actual estimated spend back into the budget ledger.
 */
export async function extractWorkloadFromText(description) {
  const env = getEnv();

  if (!env.llmApiKey) {
    const err = new Error(
      'AI extraction is currently unavailable because LLM_API_KEY is not configured. Please enter your workload manually.'
    );
    err.status = 503;
    err.code = 'AI_NOT_CONFIGURED';
    err.fallbackToManual = true;
    throw err;
  }

  const reservation = await reserveDailyAiBudget(MAX_ESTIMATED_COST_PER_CALL_USD);
  if (!reservation.allowed) {
    const err = new Error(
      `Daily AI extraction budget cap ($${reservation.capUsd.toFixed(2)}) has been reached. Please use manual workload entry.`
    );
    err.status = 429;
    err.code = 'DAILY_AI_BUDGET_EXCEEDED';
    err.fallbackToManual = true;
    throw err;
  }

  let actualCost = 0;
  try {
    const providerResult = await callConfiguredLlmProvider(description, env);
    actualCost = Math.min(
      MAX_ESTIMATED_COST_PER_CALL_USD,
      Number(providerResult.estimatedCostUsd) || 0.002
    );

    let parsedJson;
    try {
      parsedJson = parseJsonResponse(providerResult.rawText);
    } catch {
      const err = new Error('AI returned malformed JSON. Please review and enter fields manually.');
      err.status = 502;
      err.code = 'AI_MALFORMED_RESPONSE';
      err.fallbackToManual = true;
      throw err;
    }

    const workload = validateExtractedWorkload(parsedJson);
    return {
      workload,
      requiresUserConfirmation: true,
      budgetStorage: reservation.storage,
    };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error(
        'AI extraction timed out. Please try again or enter your workload manually.'
      );
      timeoutErr.status = 504;
      timeoutErr.code = 'AI_TIMEOUT';
      timeoutErr.fallbackToManual = true;
      throw timeoutErr;
    }
    if (err.fallbackToManual) {
      throw err;
    }
    const providerErr = new Error(
      'Unable to reach the AI extraction service right now. Please continue with manual workload entry.'
    );
    providerErr.status = 502;
    providerErr.code = 'AI_PROVIDER_ERROR';
    providerErr.fallbackToManual = true;
    throw providerErr;
  } finally {
    await settleDailyAiBudget({
      usageDate: reservation.usageDate,
      reservedUsd: reservation.reservedUsd,
      actualUsd: actualCost,
      storage: reservation.storage,
    });
  }
}

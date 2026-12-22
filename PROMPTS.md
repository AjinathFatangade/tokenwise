# PROMPTS.md — AI Extraction Prompts & Validation Rules

TokenWise uses an LLM **strictly** to translate natural-language workload descriptions into structured JSON inputs. It never uses prompts to compute prices or cost savings.

## System Prompt (`SYSTEM_EXTRACTION_PROMPT` in `backend/services/aiExtractionService.js`)

```text
You are a structured workload extraction assistant for TokenWise, an LLM cost analyzer.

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
5. If quality requirement is not stated, infer a sensible default and include "qualityRequirement" in "inferredFields".
```

## Example User Input
> "Our company processes approximately 100,000 customer support requests per month. Each request consumes around 2,000 input tokens and 500 output tokens. We currently use GPT-4o. Approximately 60% of our prompts contain repeated instructions."

## Example Expected Output JSON
```json
{
  "name": "Customer Support Requests",
  "provider": "openai",
  "model": "gpt-4o",
  "requestsPerMonth": 100000,
  "inputTokens": 2000,
  "outputTokens": 500,
  "taskType": "customer_support",
  "qualityRequirement": "medium",
  "repeatedPrefixShare": 60,
  "batchEligibleShare": 0,
  "inferredFields": ["qualityRequirement", "batchEligibleShare"],
  "confidenceNotes": "Assumed medium quality and 0% batch eligibility since neither was stated."
}
```

## Validation & Safety Rules
1. Optional markdown code fences are stripped safely before `JSON.parse`.
2. Output is validated by `aiExtractedWorkloadSchema` (Zod): finite positive `requestsPerMonth`, non-negative tokens within realistic bounds, valid enums, percentages in `[0, 100]`.
3. Any null `provider` or `model` is explicitly appended to `inferredFields` and normalized to a default (`openai` / `gpt-4o`) strictly as an editable suggestion.
4. UI displays amber `Inferred` badges and requires the user to click **Confirm & Add Workload** before calculating costs.
5. Timeouts (`AI_REQUEST_TIMEOUT_MS`, default 15s), malformed JSON, schema violations, missing `LLM_API_KEY`, or exhausted `$5/day` budget all return `fallbackToManual: true` while preserving the user's description text.

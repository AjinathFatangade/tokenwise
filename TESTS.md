# TESTS.md — Automated Test Suite & Verified Results

Execution Date: **2026-12-22**
Test Framework: **Vitest v3.2.7** + **Supertest**
Command:
```bash
cd backend
npm test
```

## Actual Execution Summary
- **Test Files**: `3 passed (3)`
- **Total Tests**: `30 passed (30)`
- **Duration**: `1.48s`

## Detailed Test Inventory

### 1. Deterministic Cost Engine (`backend/tests/costEngine.test.js` — 10 tests)
1. `calculates exact monthly input-token cost` — Verifies 100K × 2,000 tokens × `$2.50/1M` = `$500.00`. (**PASS**)
2. `calculates exact monthly output-token cost` — Verifies 100K × 500 tokens × `$10.00/1M` = `$500.00`. (**PASS**)
3. `calculates exact total monthly cost and annual savings` — Confirms `$1,000.00` baseline, exact monthly savings subtraction, and `annual = monthly × 12`. (**PASS**)
4. `prevents double-counting across sequential optimization levers` — Verifies accounting identity `baseline - sum(sequential levers) === finalOptimized`, non-negative spend, and sequential savings `<=` naive standalone sum. (**PASS**)
5. `respects minimum cache token threshold (no caching below 1,024 tokens)` — Ensures 500-token average prompts return `eligible: false` and `$0` caching savings. (**PASS**)
6. `applies batch discount strictly to batch-eligible share and skips unsupported models` — Confirms DeepSeek returns `$0` batch savings and OpenAI applies `40% × 50% = 20%` cleanly. (**PASS**)
7. `never downgrades or routes workloads marked critical quality` — Confirms `critical` quality pins the chosen model (`$0` downgrade, `$0` routing). (**PASS**)
8. `triggers committed capacity only when includeCommittedCapacity is true` — Confirms optional 20% scenario toggles accurately. (**PASS**)
9. `returns high_savings_consultation CTA above $1,000/mo and already_efficient below $50/mo` — Verifies conditional CTA thresholds strictly from calculated spend. (**PASS**)
10. `safely handles zero input tokens when output tokens are positive` — Guards against `NaN`, division by zero, and spurious caching savings. (**PASS**)

### 2. Zod & AI Extraction Validation (`backend/tests/validation.test.js` — 8 tests)
11. `accepts valid structured AI workload output` (**PASS**)
12. `rejects invalid structured AI output (missing fields or wrong types)` (**PASS**)
13. `strips optional markdown code fences when parsing AI JSON` (**PASS**)
14. `flags missing provider/model as inferred when AI leaves them null` (**PASS**)
15. `rejects missing workload fields, negative tokens, and out-of-range percentages` (**PASS**)
16. `rejects models with unavailable enterprise-only pricing` (Groq `llama-3.3-70b-versatile`) (**PASS**)
17. `rejects invalid email addresses in lead capture` (**PASS**)
18. `rejects malformed or short public report IDs` (**PASS**)

### 3. REST API, Security & Privacy (`backend/tests/api.test.js` — 12 tests)
19. `GET /api/health returns 200 with service configuration flags` (including rate-limit headers) (**PASS**)
20. `GET /api/catalog returns verified models and providers` (**PASS**)
21. `POST /api/cost/analyze returns deterministic calculation for valid payload` (**PASS**)
22. `POST /api/workloads/validate rejects invalid workloads with 400` (**PASS**)
23. `POST /api/ai/extract-workload falls back gracefully to manual when AI is unavailable` (`503 AI_NOT_CONFIGURED`, `fallbackToManual: true`) (**PASS**)
24. `GET /api/reports/public/:publicId rejects invalid IDs with 400` (**PASS**)
25. `GET /api/reports/public/:publicId returns 503 safely when database is not configured` (**PASS**)
26. `POST /api/leads rejects invalid email with 400` (**PASS**)
27. `returns 404 for unknown API routes` (**PASS**)
28. `enforces strict privacy stripping on public report projections` (no `id`, `email`, `company_name`) (**PASS**)
29. `renders Open Graph & Twitter metadata and escapes XSS characters` (**PASS**)
30. `enforces daily AI spend cap atomically across calls` (**PASS**)

## Frontend Production Build Verification
Command:
```bash
cd frontend
npm run build
```
Result: **PASS** — `2135 modules transformed`, `dist/index.html` (1.83 kB), `dist/assets/index-DZA0vf2n.css` (47.11 kB), `dist/assets/index-Mi3M93XU.js` (825.69 kB).

## Not Yet Run (Blocked by Missing External Credentials)
- Live Neon PostgreSQL write/read integration tests (requires `DATABASE_URL`).
- Live LLM provider extraction tests (requires `LLM_API_KEY`).
- Live Resend transactional email delivery test (requires `RESEND_API_KEY` + verified sender).
- Live Render/Vercel production smoke tests and Lighthouse audit (requires deployment).

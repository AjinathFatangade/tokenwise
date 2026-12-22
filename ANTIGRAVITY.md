# ANTIGRAVITY.md

Project context and engineering guardrails for **TokenWise — LLM Cost Optimizer** (Meterline Web Development Intern assignment).

## Core Rules
1. JavaScript only (`.js` backend, `.jsx` frontend). No TypeScript, no MongoDB/Mongoose.
2. AI is used **strictly** to parse plain-English workload descriptions into Zod-validated JSON. Never use AI for pricing or cost calculations.
3. All pricing lives in `backend/config/pricingCatalogue.js` with official source URLs and `lastVerified` dates. Never invent prices.
4. Optimization runs in one strict sequential pipeline inside `backend/services/costEngine.js` to prevent double-counting.
5. Public reports must never expose emails, company names, roles, spend bands, or internal UUIDs.
6. Never commit secrets (`.env` files are gitignored).
7. When external credentials (`DATABASE_URL`, `LLM_API_KEY`, `RESEND_API_KEY`) are absent, fail safely with clear user-facing fallbacks—never fake success.

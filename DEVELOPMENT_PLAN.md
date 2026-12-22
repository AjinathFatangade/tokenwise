# TokenWise — Development Plan & Checklist

Created: 2026-12-22
Project path: `C:\Users\ajina\.gemini\antigravity\scratch\tokenwise`

## 1. Workspace Inspection Summary

### Existing Files Found at Start
- Git repository initialized with 2 commits:
  - `391ebb2 chore: initialize TokenWise frontend and backend`
  - `0ccc43b feat: build SaaS landing page and UI shell`
- `frontend/`: React 19 + Vite 6 + Tailwind CSS v4 + React Router DOM 7 + Axios + Recharts + Lucide React.
- `backend/`: Express 5 + Zod + Helmet + CORS + Express Rate Limit + dotenv + Vitest + Supertest.
- `.gitignore`: Properly ignores `node_modules/`, `dist/`, `.env`, logs, coverage.

### Missing Components Identified & Built
- Backend database package (`pg`) and email package (`resend`).
- PostgreSQL `schema.sql` and safe database connection layer (`database/db.js`).
- Verified pricing catalogue (`config/pricingCatalogue.js`).
- Deterministic cost engine with 5 sequenced optimization levers and double-counting prevention (`services/costEngine.js`).
- AI natural-language workload extraction service with configurable provider, timeout, Zod validation, and atomic $5/day budget cap (`services/aiExtractionService.js`, `services/budgetService.js`).
- REST API routes, controllers, rate limiters, and error handling.
- Report persistence, PII-safe public report endpoints, lead capture, Resend email integration, price alert subscriptions, and server-rendered Open Graph / Twitter metadata (`GET /report/:publicId`).
- Full frontend interactive workflow, dashboard charts, strategy comparison table, conditional CTAs, lead capture, price alerts, and public report viewer.
- 30 automated Vitest + Supertest tests (`costEngine.test.js`, `validation.test.js`, `api.test.js`).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`), deployment configs (`render.yaml`, `frontend/vercel.json`).
- All required root documentation files.

### Environment / External Service Notes
- `DATABASE_URL`, `LLM_API_KEY`, and `RESEND_API_KEY` are intentionally not configured in `backend/.env`.
- All integrations read strictly from environment variables, fail safely with clear fallback messages when unconfigured, and never fabricate external API successes.

---

## 2. Implementation Checklist

### Stage 1: Foundation & Database Schema
- [x] Inspect existing workspace and git history
- [x] Research and verify official LLM provider pricing via web search
- [x] Install `pg` and `resend` in `backend/`
- [x] Write `backend/schema.sql` (`reports`, `workloads`, `leads`, `price_alerts`, `usage_limits`)
- [x] Create `backend/config/env.js` and `backend/database/db.js` + `backend/database/migrate.js`
- [x] Update `backend/.env.example` and `frontend/.env.example`

### Stage 2: Pricing Catalogue & Deterministic Cost Engine
- [x] Create `backend/config/pricingCatalogue.js` with verified OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq models (input/output/cache/batch prices, official URLs, verified dates) + unavailable enterprise-only flag for Groq `llama-3.3-70b-versatile`
- [x] Create `backend/schemas/workloadSchemas.js` (Zod schemas)
- [x] Create `backend/services/costEngine.js`:
  - [x] Monthly token & base cost calculations
  - [x] Lever 1: Quality-matched model downgrade (pins `critical` workloads)
  - [x] Lever 2: Prompt caching (provider-specific rates, write multipliers, min token threshold)
  - [x] Lever 3: Batch processing (eligible share only)
  - [x] Lever 4: Intelligent model routing (remaining non-batch real-time share only)
  - [x] Lever 5: Meterline committed capacity (20% flat assignment assumption, clearly labeled)
  - [x] Strict sequential calculation pipeline (zero double-counting) + standalone per-lever scenarios
  - [x] Top 3 actionable recommendations with explanations, quality considerations, and assumptions
  - [x] Conditional CTA flags (`> $1,000/mo` consultation, `< $50/mo` efficient + price alerts)

### Stage 3: Backend Services, Security & REST API
- [x] `backend/middleware/rateLimiters.js` (general, AI strict, lead/report limiters)
- [x] `backend/middleware/errorHandler.js`
- [x] `backend/utils/ids.js` (CSPRNG public report IDs)
- [x] `backend/utils/ogMeta.js` (server-rendered OG & Twitter/X HTML for `GET /report/:publicId`)
- [x] `backend/services/budgetService.js` (atomic PostgreSQL daily $5 AI cap reservations & adjustments)
- [x] `backend/services/aiExtractionService.js` (OpenAI-compatible / Gemini / Anthropic configurable extraction with timeout, JSON parsing, Zod validation, inferred fields flagging, graceful manual fallback)
- [x] `backend/services/reportService.js` (transactional report + workload persistence, public-safe projection stripping PII and internal IDs)
- [x] `backend/services/leadService.js` (lead + price alert persistence, duplicate prevention)
- [x] `backend/services/emailService.js` (Resend integration)
- [x] Controllers & Routes (`GET /api/health`, `GET /api/catalog`, `POST /api/ai/extract-workload`, `POST /api/workloads/validate`, `POST /api/cost/analyze`, `POST /api/reports`, `GET /api/reports/public/:publicId`, `GET /report/:publicId`, `POST /api/leads`, `POST /api/price-alerts`)

### Stage 4: Frontend Application
- [x] Reusable `Footer.jsx`, `AppLayout.jsx`, `utils/format.js`, `utils/validation.js`, `hooks/useLocalStorage.js`, `constants/workloads.js`
- [x] Complete `services/api.js`
- [x] Interactive `Optimizer.jsx` flow supporting:
  - [x] Manual multi-workload entry, add/edit/remove, validation messages, `localStorage` autosave/restore
  - [x] AI natural-language intake panel with example prompts & graceful fallback banner
  - [x] Editable AI-extracted workload review panel highlighting `inferredFields` with explicit confirmation gate
  - [x] Full Results Dashboard: 5 KPI cards, Workload Breakdown table, 3 Recharts charts (Current vs Optimized, Savings by Strategy, Workload Spending Breakdown), Top 3 Recommendations, Individual vs Sequential strategy comparison table, Assumptions disclosure
  - [x] Conditional CTA (`> $1,000/mo` consultation CTA or `< $50/mo` efficient notice + Price Alert signup)
  - [x] Save & Share flow: Save Report button, Shareable Public URL modal with copy action, Email Lead Capture card
- [x] Complete `Report.jsx` public shareable report viewer with loading/not-found/error states and zero PII display
- [x] Responsive mobile/tablet/desktop layout & accessibility

### Stage 5: Automated Testing & Verification
- [x] `backend/tests/costEngine.test.js` (10 tests)
- [x] `backend/tests/validation.test.js` (8 tests)
- [x] `backend/tests/api.test.js` (12 tests)
- [x] Run `npm test` in backend (30/30 passed)
- [x] Run `npm run build` in frontend (clean production bundle)
- [ ] Live Neon PostgreSQL, LLM API, and Resend integration tests (blocked until credentials are provided)

### Stage 6: Documentation, CI/CD & Deployment Config
- [x] `.github/workflows/ci.yml`
- [x] `frontend/vercel.json`, `render.yaml`
- [x] `docs/DEPLOYMENT.md`
- [x] All required root docs created (`README.md`, `ANTIGRAVITY.md`, `ASSIGNMENT.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`)
- [ ] Provision Neon, Render, Vercel, Resend, and LLM API credentials & verify live production deployment
- [ ] Complete 3 real customer interviews and record notes in `CUSTOMER_CONVERSATIONS.md`
- [ ] Capture live screenshots & run Lighthouse audit on deployed URL

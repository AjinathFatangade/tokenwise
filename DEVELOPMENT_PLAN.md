# TokenWise — Development Plan & Checklist

Created: 2026-12-22
Project path: `C:\Users\ajina\.gemini\antigravity\scratch\tokenwise`

## 1. Workspace Inspection Summary

### Existing Files Found
- Git repository initialized with 2 commits:
  - `391ebb2 chore: initialize TokenWise frontend and backend`
  - `0ccc43b feat: build SaaS landing page and UI shell`
- `frontend/`: React 19 + Vite 6 + Tailwind CSS v4 + React Router DOM 7 + Axios + Recharts + Lucide React.
  - Working landing page (`Home.jsx`, `Navbar.jsx`, `Hero.jsx`).
  - Placeholder pages (`Optimizer.jsx`, `Report.jsx`).
  - Basic `services/api.js` with `checkHealth()`.
- `backend/`: Express 5 + Zod + Helmet + CORS + Express Rate Limit + dotenv + Vitest + Supertest.
  - Minimal `server.js` exposing only `GET /api/health`.
- `.gitignore`: Properly ignores `node_modules/`, `dist/`, `.env`, logs, coverage.

### Missing Components Identified
- Backend database package (`pg`) and email package (`resend`).
- PostgreSQL `schema.sql` and safe database connection layer (`database/db.js`).
- Verified pricing catalogue (`config/pricingCatalogue.js`).
- Deterministic cost engine with 5 sequenced optimization levers and double-counting prevention (`services/costEngine.js`).
- AI natural-language workload extraction service with configurable provider, timeout, Zod validation, and atomic $5/day budget cap (`services/aiExtractionService.js`, `services/budgetService.js`).
- REST API routes, controllers, rate limiters, and error handling.
- Report persistence, PII-safe public report endpoints, lead capture, Resend email integration, price alert subscriptions, and server-rendered Open Graph / Twitter metadata.
- Full frontend interactive workflow: Manual Workload Input, AI Intake, Editable Review, Cost Dashboard with Recharts, Top 3 Recommendations, Conditional CTAs (>$1,000/mo and <$50/mo), Lead Capture, Price Alert signup, Public Report page.
- Automated Vitest + Supertest test suite (cost engine, Zod validation, API, privacy, fallback, rate limiting).
- GitHub Actions CI workflow (`.github/workflows/ci.yml`), deployment configs (`render.yaml`, `frontend/vercel.json`).
- All required documentation files.

### Environment / External Service Notes
- `DATABASE_URL`, `LLM_API_KEY`, and `RESEND_API_KEY` are currently not configured in `backend/.env`.
- All integrations must read strictly from environment variables, fail safely with informative messages when unconfigured, and never fabricate external API successes.

---

## 2. Implementation Checklist

### Stage 1: Foundation & Database Schema
- [x] Inspect existing workspace and git history
- [x] Research and verify official LLM provider pricing via web search
- [ ] Install `pg` and `resend` in `backend/`
- [ ] Write `backend/schema.sql` (`reports`, `workloads`, `leads`, `price_alerts`, `usage_limits`)
- [ ] Create `backend/config/env.js` and `backend/database/db.js` + `backend/database/migrate.js`
- [ ] Update `backend/.env.example` and `frontend/.env.example`

### Stage 2: Pricing Catalogue & Deterministic Cost Engine
- [ ] Create `backend/config/pricingCatalogue.js` with verified OpenAI, Anthropic, Google Gemini, Mistral, and DeepSeek models (input/output/cache/batch prices, official URLs, verified dates) + unverified/enterprise note for Groq Llama tiers
- [ ] Create `backend/schemas/workloadSchemas.js` (Zod schemas)
- [ ] Create `backend/services/costEngine.js`:
  - [ ] Monthly token & base cost calculations
  - [ ] Lever 1: Quality-matched model downgrade
  - [ ] Lever 2: Prompt caching (provider-specific rates & prefix rules)
  - [ ] Lever 3: Batch processing (eligible share only)
  - [ ] Lever 4: Intelligent model routing (explicit split assumptions)
  - [ ] Lever 5: Meterline committed capacity (20% flat assignment assumption, clearly labeled)
  - [ ] Strict sequential calculation pipeline (zero double-counting) + standalone per-lever scenarios
  - [ ] Top 3 actionable recommendations with explanations, quality considerations, and assumptions
  - [ ] Conditional CTA flags (`> $1,000/mo` consultation, `< $50/mo` efficient + price alerts)

### Stage 3: Backend Services, Security & REST API
- [ ] `backend/middleware/rateLimiters.js` (general, AI strict, lead/report limiters)
- [ ] `backend/middleware/errorHandler.js`
- [ ] `backend/utils/ids.js` (CSPRNG public report IDs)
- [ ] `backend/utils/ogMeta.js` (server-rendered OG & Twitter/X HTML for `/report/:publicId`)
- [ ] `backend/services/budgetService.js` (atomic PostgreSQL daily $5 AI cap reservations & adjustments)
- [ ] `backend/services/aiExtractionService.js` (OpenAI-compatible / Gemini / Anthropic configurable extraction with timeout, JSON parsing, Zod validation, inferred fields flagging, graceful manual fallback)
- [ ] `backend/services/reportService.js` (transactional report + workload persistence, public-safe projection stripping PII and internal IDs)
- [ ] `backend/services/leadService.js` (lead + price alert persistence, duplicate prevention)
- [ ] `backend/services/emailService.js` (Resend integration)
- [ ] Controllers & Routes (`GET /api/health`, `GET /api/catalog`, `POST /api/ai/extract-workload`, `POST /api/workloads/validate`, `POST /api/cost/analyze`, `POST /api/reports`, `GET /api/reports/public/:publicId`, `GET /report/:publicId/meta`, `POST /api/leads`, `POST /api/price-alerts`)

### Stage 4: Frontend Application
- [ ] Reusable `Footer.jsx`, `AppLayout.jsx`, `utils/format.js`, `hooks/useLocalStorage.js`, `constants/workloads.js`
- [ ] Complete `services/api.js`
- [ ] Interactive `Optimizer.jsx` flow supporting:
  - [ ] Manual multi-workload entry, add/edit/remove, validation messages, `localStorage` autosave/restore
  - [ ] AI natural-language intake panel with example prompts & graceful fallback banner
  - [ ] Editable AI-extracted workload review panel highlighting `inferredFields` with explicit confirmation gate
  - [ ] Full Results Dashboard: 5 KPI cards, Workload Breakdown table, 3 Recharts charts (Current vs Optimized, Savings by Strategy, Workload Spending Breakdown), Top 3 Recommendations, Individual vs Sequential strategy toggle/table, Assumptions disclosure
  - [ ] Conditional CTA (`> $1,000/mo` consultation CTA or `< $50/mo` efficient notice + Price Alert signup)
  - [ ] Save & Share flow: Save Report button, Shareable Public URL modal with copy action, Email Lead Capture card
- [ ] Complete `Report.jsx` public shareable report viewer with loading/not-found/error states and zero PII display
- [ ] Responsive mobile/tablet/desktop polish & accessibility

### Stage 5: Automated Testing & Verification
- [ ] `backend/tests/costEngine.test.js` (input/output/total cost, annual savings, caching, batch, downgrade, routing, committed capacity, double-counting prevention, zero/edge cases)
- [ ] `backend/tests/validation.test.js` (valid/invalid AI JSON, missing fields, negative values, bad percentages, invalid email)
- [ ] `backend/tests/api.test.js` (health, catalog, validate, analyze, invalid public ID, PII redaction, manual fallback when AI unavailable, DB error handling, rate limiting)
- [ ] Run `npm test` in backend and fix any failures
- [ ] Run `npm run build` in frontend and verify clean production bundle
- [ ] Smoke-test live Express backend endpoints

### Stage 6: Documentation, CI/CD & Deployment Config
- [ ] `.github/workflows/ci.yml`
- [ ] `frontend/vercel.json`, `render.yaml`
- [ ] `docs/DEPLOYMENT.md`
- [ ] All required root docs: `README.md`, `ANTIGRAVITY.md`, `ASSIGNMENT.md`, `ARCHITECTURE.md`, `BUILD_LOG.md`, `RETRO.md`, `TESTS.md`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`, `LANDING_COPY.md`, `METRICS.md`
- [ ] Final requirement-by-requirement verification checklist

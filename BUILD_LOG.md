# BUILD_LOG.md

Factual daily engineering log for TokenWise. Only actual work performed and verified dates are recorded.

## Day 1 — 2026-12-21

### Built
- Initialized Git repository and separated `frontend/` (React 19, Vite 6, Tailwind CSS v4, React Router DOM 7, Axios, Recharts, Lucide React) and `backend/` (Express 5, Zod, Helmet, CORS, Express Rate Limit, dotenv, Vitest, Supertest).
- Added initial `GET /api/health` endpoint and `.env.example` templates.
- Built the SaaS landing page (`Home.jsx`, `Navbar.jsx`, `Hero.jsx`) and route shells (`Optimizer.jsx`, `Report.jsx`).
- Created commits `391ebb2` and `0ccc43b`.

### Decisions
- JavaScript-only ES modules across both frontend and backend for readability and simplicity.
- Dark slate + emerald/cyan palette with clear "Illustrative Example" labels on landing-page preview numbers.

### Blockers
- External credentials (`DATABASE_URL`, `LLM_API_KEY`, `RESEND_API_KEY`) not yet provisioned.

### Next
- Complete pricing verification, schema, cost engine, APIs, interactive optimizer UI, tests, docs, and CI/CD.

---

## Day 2 — 2026-12-22

### Built
- Verified official LLM API pricing across OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, and Groq using live web search (`PRICING_SOURCES.md`).
- Installed `pg` and `resend` in `backend/`.
- Authored `backend/schema.sql`, `backend/database/db.js`, `backend/database/migrate.js`, and `backend/config/pricingCatalogue.js`.
- Built Zod validation schemas (`backend/schemas/workloadSchemas.js`) and deterministic cost engine (`backend/services/costEngine.js`) with 5 sequenced levers and double-counting prevention.
- Implemented all backend middleware, utilities (`ids.js`, `ogMeta.js`), services (`budgetService.js`, `aiExtractionService.js`, `reportService.js`, `leadService.js`, `emailService.js`), controllers, and routes.
- Built complete interactive frontend: `Optimizer.jsx`, `WorkloadForm.jsx`, `WorkloadCard.jsx`, `AiIntakePanel.jsx`, `CostDashboard.jsx`, `SpendCharts.jsx`, `LeadCaptureCard.jsx`, `PriceAlertCard.jsx`, `ShareReportModal.jsx`, `Report.jsx`, `Footer.jsx`, and `AppLayout.jsx`.
- Wrote 30 automated tests (`costEngine.test.js`, `validation.test.js`, `api.test.js`).
- Added `.github/workflows/ci.yml`, `render.yaml`, `frontend/vercel.json`, `docs/DEPLOYMENT.md`, and complete project documentation.
- Caught and fixed two real defects during first verification run:
  1. Incorrect relative import path in `frontend/src/layouts/AppLayout.jsx`.
  2. `findDowngradeCandidates` switched `gpt-4o` to cheaper same-tier `gpt-4.1` even when `qualityRequirement === 'critical'`; updated to pin critical workloads to the user's chosen model.

### Decisions
- Excluded Groq `llama-3.3-70b-versatile` and `llama-3.1-8b-instant` from automated calculations because public self-serve pricing moved to Enterprise / Contact Sales.
- Conservatively used DeepSeek Peak rates (noting Off-Peak is 50% lower).
- Added strict sequential breakdown alongside standalone estimates so users can see the exact dollar amount of double-counting prevented.

### Blockers
- Live Neon PostgreSQL, LLM API key, and Resend credentials are still required to verify production DB writes, live AI extraction, live email delivery, and Vercel/Render deployments.

### Next
- Provision Neon, Resend, LLM key, Render, and Vercel accounts; run `npm run db:migrate`; verify end-to-end production flow; collect real customer conversations.

---

## Day 3 — Pending

### Built
- *Not yet started.*

### Decisions
- *TBD.*

### Blockers
- *TBD.*

### Next
- *Connect Neon PostgreSQL and run live database integration checks.*

---

## Day 4 — Pending

### Built
- *Not yet started.*

### Decisions
- *TBD.*

### Blockers
- *TBD.*

### Next
- *Configure LLM provider and Resend API keys; verify live extraction and email delivery.*

---

## Day 5 — Pending

### Built
- *Not yet started.*

### Decisions
- *TBD.*

### Blockers
- *TBD.*

### Next
- *Deploy backend to Render and frontend to Vercel; verify Open Graph previews on shared URLs.*

---

## Day 6 — Pending

### Built
- *Not yet started.*

### Decisions
- *TBD.*

### Blockers
- *TBD.*

### Next
- *Collect 3 real customer conversations, run Lighthouse audit, capture screenshots, finalize demo.*

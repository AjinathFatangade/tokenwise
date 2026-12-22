# ARCHITECTURE.md — TokenWise System Architecture

## 1. High-Level Flow

```text
User (Browser / Mobile)
  │
  ▼
React + Vite Frontend (Vercel)
  │  Axios REST calls (VITE_API_URL)
  ▼
Express 5 REST API (Render)
  ├── Helmet, CORS allowlist, 100KB body limit, IP rate limiters
  ├── Zod Request Validation (`backend/schemas/workloadSchemas.js`)
  ├── AI Extraction Service (`backend/services/aiExtractionService.js`)
  │     └── Atomic Daily $5 Budget Cap (`backend/services/budgetService.js`)
  ├── Deterministic Cost Engine (`backend/services/costEngine.js`)
  │     └── Verified Pricing Catalogue (`backend/config/pricingCatalogue.js`)
  ├── Report Service (`backend/services/reportService.js`)
  │     └── Public-safe projection + Open Graph HTML (`backend/utils/ogMeta.js`)
  ├── Lead & Price Alert Service (`backend/services/leadService.js`)
  └── Resend Email Service (`backend/services/emailService.js`)
  │
  ▼
Neon PostgreSQL (`pg` Pool, parameterized SQL, ACID transactions)
```

## 2. Frontend Architecture (`frontend/`)
- **Routing (`App.jsx`)**: React Router DOM v7 routes:
  - `/` (`Home.jsx`): SaaS landing page explaining workflow, benefits, providers, illustrative sequenced example, FAQ, and live API health status.
  - `/optimizer` (`Optimizer.jsx`): End-to-end interactive workspace supporting manual multi-workload entry, `localStorage` autosave, natural-language AI intake, editable review of AI-inferred fields, deterministic dashboard, charts, recommendations, conditional CTAs, save/share modal, and email lead capture.
  - `/report/:publicId` (`Report.jsx`): Read-only public report viewer with zero PII exposure.
- **Components**: Reusable modular components (`Navbar`, `Footer`, `WorkloadForm`, `WorkloadCard`, `AiIntakePanel`, `CostDashboard`, `SpendCharts`, `LeadCaptureCard`, `PriceAlertCard`, `ShareReportModal`).
- **State & Persistence**: React state + `useLocalStorage` hook for preserving unfinished workload drafts across refreshes. No financial calculations happen inside React components.

## 3. Backend Architecture (`backend/`)
- Strict layering: **Routes → Controllers → Services → Database/Config**.
- `config/env.js`: Centralized environment reader; never logs secrets.
- `config/pricingCatalogue.js`: Single source of truth for verified provider model rates, cache rules, batch discounts, official URLs, and verification dates.
- `database/db.js`: Lazy singleton `pg.Pool` with SSL detection for Neon hosts, parameterized query wrapper, `withTransaction` helper, and safe `pingDatabase()`.
- `services/costEngine.js`: Pure, side-effect-free JavaScript functions executing the 5-step sequential pipeline to prevent double-counting.
- `services/aiExtractionService.js`: Supports `openai`, `gemini`, `anthropic`, and `openai_compatible` endpoints via native `fetch` with `AbortController` timeouts. Responses pass through JSON fence stripping and Zod validation before reaching the user.
- `services/budgetService.js`: Uses PostgreSQL `ON CONFLICT ... DO UPDATE` guarded by `(reserved_amount + actual_amount + $2) <= $3` inside a transaction to prevent concurrent requests from bursting past `DAILY_AI_BUDGET_USD` ($5). Falls back to an in-memory ledger only in local environments lacking `DATABASE_URL`.
- `services/reportService.js`: Inserts report snapshots and normalized workload rows atomically inside one transaction. Generates 128-bit entropy URL-safe `public_id`s via `crypto.randomBytes(16).toString('base64url')`.

## 4. Database Schema (`backend/schema.sql`)
- `reports`: Saved analysis summary & full JSONB snapshot indexed by unique `public_id`.
- `workloads`: Normalized workloads linked via `report_id` foreign key (`ON DELETE CASCADE`).
- `leads`: Private email & optional business metadata (`company_name`, `role`, `spend_band`). Unique index on `(report_id, LOWER(email))` prevents duplicate submissions.
- `price_alerts`: Subscriptions for users whose workloads are already efficient (`< $50/mo` savings).
- `usage_limits`: Daily AI spend ledger (`usage_date`, `reserved_amount`, `actual_amount`, `request_count`).

## 5. API Endpoints
- `GET /api/health` — API health + configuration status of DB, AI, Email.
- `GET /api/catalog` — Public verified pricing catalogue.
- `POST /api/ai/extract-workload` — Natural-language workload parsing (strictly rate-limited: 15/hr/IP).
- `POST /api/workloads/validate` — Server-side Zod validation.
- `POST /api/cost/analyze` — Deterministic cost & optimization analysis.
- `POST /api/reports` — Re-computes analysis server-side and saves report + workloads transactionally.
- `GET /api/reports/public/:publicId` — Returns strictly redacted public projection.
- `GET /report/:publicId` — Server-rendered HTML with Open Graph & Twitter/X metadata, redirecting interactive browsers to the SPA.
- `POST /api/leads` — Persists lead + sends transactional email via Resend.
- `POST /api/price-alerts` — Stores price-alert email subscriptions.

## 6. Security & Privacy
- **Headers & CORS**: Helmet defaults + strict `FRONTEND_URL` allowlist.
- **Abuse protection**: Global limiter (200 req / 15m), AI extraction limiter (15 req / hr), report/lead limiter (20 req / 15m), 100KB JSON limit.
- **Injection / XSS safety**: Parameterized SQL everywhere; HTML escaping in `ogMeta.js` and `emailService.js`.
- **Privacy boundary**: `toPublicReportProjection()` explicitly allowlists safe fields so `id`, `email`, `company_name`, `role`, and `spend_band` can never leak into public endpoints.
- **Server-side authority**: `POST /api/reports` ignores client-calculated numbers and re-runs `analyzeWorkloads()` on the server.

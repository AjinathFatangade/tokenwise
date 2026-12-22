# TokenWise — LLM Cost Optimizer

Full-stack web application built for the **Meterline Web Development Intern** assignment. TokenWise helps engineering teams analyze LLM API workloads, uncover quality-matched cost optimizations, and share deterministic savings reports without exposing private information.

## Features

- **Manual Multi-Workload Entry**: Add, edit, remove, and validate multiple workloads with `localStorage` autosave/restore.
- **AI Natural-Language Workload Intake**: Describe workloads in plain English. A configurable LLM backend (`openai`, `gemini`, `anthropic`, or `openai_compatible`) extracts structured JSON validated with Zod, flags `inferredFields`, and requires user review before calculating. Falls back gracefully to manual entry if unconfigured, rate-limited, timed out, or over the $5/day budget cap.
- **Deterministic Cost Engine (Zero AI Math)**: All pricing and savings run in pure JavaScript (`backend/services/costEngine.js`) using a strict sequential pipeline to prevent double-counting:
  1. Quality-matched model downgrade (same-provider preferred)
  2. Prompt caching (provider-specific rates, write multipliers, and min token thresholds)
  3. Batch processing (eligible share only)
  4. Intelligent model routing (remaining real-time share only)
  5. Optional Meterline 20% committed-capacity assignment scenario (clearly labeled assumption)
- **Interactive Results Dashboard**: 5 KPI cards, 3 Recharts visualizations (Current vs Optimized, Savings by Strategy Sequential vs Standalone, Workload Breakdown), top 3 recommendations with trade-offs & assumptions, and conditional CTAs (`> $1,000/mo` consultation, `< $50/mo` efficiency message + price alerts).
- **Save, Lead Capture & Email**: Save reports transactionally to Neon PostgreSQL, optionally email a summary & share link via Resend, with duplicate-submission protection.
- **Shareable Public Reports**: Cryptographically random `public_id` URLs with strict PII redaction (no emails, company names, roles, or internal UUIDs) and server-rendered Open Graph / Twitter Card metadata.
- **Security Controls**: Helmet, CORS allowlist, IP rate limiters, 100KB payload limit, Zod validation, parameterized SQL, and atomic PostgreSQL daily AI spend cap ($5/day).

## Tech Stack

- **Frontend**: React 19, Vite 6, JavaScript (JSX), Tailwind CSS v4, React Router DOM 7, Axios, Recharts, Lucide React
- **Backend**: Node.js, Express 5, JavaScript (ES Modules), Zod, Helmet, CORS, Express Rate Limit, `pg`, `resend`
- **Database**: Neon PostgreSQL
- **Testing**: Vitest, Supertest
- **CI/CD & Hosting**: GitHub Actions, Vercel (Frontend), Render (Backend), Neon (Database)

## Project Structure

```text
tokenwise/
├── frontend/          # React + Vite + Tailwind CSS SPA
├── backend/           # Express REST API, cost engine, AI intake, DB & tests
├── .github/workflows/ # GitHub Actions CI pipeline
├── docs/              # Deployment guide
└── *.md               # Assignment & engineering documentation
```

## Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with DATABASE_URL, LLM_API_KEY, RESEND_API_KEY when ready
npm run dev
```
The API starts at `http://localhost:5000`. Verify with `GET http://localhost:5000/api/health`.

### 2. Apply Database Schema (when `DATABASE_URL` is set)
```bash
cd backend
npm run db:migrate
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The frontend starts at `http://localhost:5173`.

## Environment Variables

### Backend (`backend/.env`)
| Variable | Purpose |
| --- | --- |
| `PORT` | Server port (default `5000`) |
| `NODE_ENV` | `development` / `production` / `test` |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `LLM_PROVIDER` | `openai`, `gemini`, `anthropic`, or `openai_compatible` |
| `LLM_API_KEY` | Provider API key (server-side only) |
| `LLM_MODEL` | Model slug used for natural-language extraction |
| `LLM_BASE_URL` | Optional custom OpenAI-compatible endpoint URL |
| `DAILY_AI_BUDGET_USD` | Hard daily AI cap in USD (default `5`) |
| `AI_REQUEST_TIMEOUT_MS` | LLM request timeout in ms (default `15000`) |
| `RESEND_API_KEY` | Resend API key for report emails |
| `EMAIL_FROM` | Verified Resend sender address |
| `FRONTEND_URL` | Allowed CORS origin & SPA URL |
| `BACKEND_URL` | Public backend URL for social metadata links |

### Frontend (`frontend/.env`)
| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Backend REST API base URL (e.g., `http://localhost:5000/api`) |

## Running Tests & Production Build

```bash
# Backend automated tests (Vitest + Supertest)
cd backend
npm test

# Frontend production build check
cd frontend
npm run build
```

## Screenshots

*Live screenshots can be added after running/deploying with production credentials.*

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), `render.yaml`, and `frontend/vercel.json`.

## Known Limitations

- `DATABASE_URL`, `LLM_API_KEY`, and `RESEND_API_KEY` are intentionally left empty in the repository; saving reports, sending emails, and live AI extraction activate once valid credentials are supplied.
- Groq Llama 3.3 70B & 3.1 8B public pricing moved to Enterprise / Contact Sales and are excluded from automated cost calculations.
- DeepSeek pricing uses conservative Peak rates (Off-Peak is 50% lower).
- Google Gemini explicit context-cache hourly storage fees are excluded from the per-token estimate.
- The 20% Meterline committed-capacity discount is a flat assignment assumption, not a live verified commercial offer.

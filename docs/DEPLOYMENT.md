# TokenWise — Deployment Guide

## Target Stack
- **Database**: Neon PostgreSQL
- **Backend API**: Render (Node.js Web Service)
- **Frontend SPA**: Vercel (Vite + React)

## 1. Set Up Neon PostgreSQL
1. Create a free project at https://neon.tech.
2. Copy the pooled or direct PostgreSQL connection string (`DATABASE_URL` ending with `?sslmode=require`).
3. Apply the schema from your terminal inside `backend/`:
   ```bash
   DATABASE_URL="postgresql://..." npm run db:migrate
   ```
   This executes `backend/schema.sql` and creates `reports`, `workloads`, `leads`, `price_alerts`, and `usage_limits`.

## 2. Deploy Backend to Render
1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint** and select this repository (reads `render.yaml`), OR create a **Web Service** with:
   - Root Directory: `backend`
   - Build Command: `npm ci`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Set the environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `DATABASE_URL` (your Neon connection string)
   - `FRONTEND_URL` (your Vercel production URL, e.g., `https://tokenwise.vercel.app`)
   - `BACKEND_URL` (your Render public URL, e.g., `https://tokenwise-api.onrender.com`)
   - `LLM_PROVIDER` (`openai`, `gemini`, `anthropic`, or `openai_compatible`)
   - `LLM_API_KEY` (server-side API key)
   - `LLM_MODEL` (e.g., `gpt-4o-mini`)
   - `DAILY_AI_BUDGET_USD=5`
   - `RESEND_API_KEY` (Resend API key)
   - `EMAIL_FROM` (verified sender, e.g., `TokenWise <reports@yourdomain.com>`)
4. Verify `GET https://<render-url>/api/health` returns `"database": "connected"`.

## 3. Deploy Frontend to Vercel
1. In Vercel, import the GitHub repository.
2. Configure Project Settings:
   - Root Directory: `frontend`
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. `frontend/vercel.json` already handles SPA client-side routing rewrites (`/optimizer`, `/report/:publicId`).
4. Add environment variable:
   - `VITE_API_URL=https://<render-url>/api`
5. Deploy and verify the footer shows `API online`.

## 4. Social Sharing Metadata (Open Graph / Twitter Card)
- The backend serves server-rendered Open Graph & Twitter/X card HTML at `GET https://<render-url>/report/:publicId` and redirects browsers to `${FRONTEND_URL}/report/:publicId`.
- When sharing links to Slack, LinkedIn, or X for rich previews, share the `metaShareUrl` returned by `POST /api/reports` (or configure Vercel edge middleware/proxy to forward bot User-Agents to the Render `/report/:publicId` endpoint).

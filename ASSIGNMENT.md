# ASSIGNMENT.md

Summary of the **Meterline Web Development Intern** assignment requirements fulfilled by TokenWise:

- **Problem**: Companies overspend on LLM APIs due to unoptimized model selection, repeated prompt prefixes, synchronous execution of batch-eligible work, and lack of visibility.
- **Solution**: TokenWise — a full-stack LLM Cost Optimizer built with React, Express, Neon PostgreSQL, configurable LLM extraction, Resend email delivery, Vitest/Supertest tests, and CI/CD.
- **Core Capabilities**:
  1. Manual multi-workload entry with validation & `localStorage` persistence.
  2. Natural-language AI intake returning Zod-validated JSON with flagged inferred fields and manual fallback.
  3. Deterministic cost engine covering Model Downgrade, Prompt Caching, Batch Processing, Model Routing, and an optional 20% Meterline committed-capacity assignment scenario—with double-counting prevention.
  4. Interactive dashboard with KPIs, 3 Recharts charts, top 3 recommendations, and conditional CTAs (`>$1,000/mo` and `<$50/mo`).
  5. Lead capture & Resend transactional email.
  6. Public shareable reports with unguessable IDs, PII stripping, and server-rendered Open Graph / Twitter Card metadata.
  7. Security controls (Helmet, CORS, rate limiting, atomic $5/day AI budget cap, parameterized SQL).
  8. Complete engineering, GTM, unit economics, testing, pricing, and retrospective documentation.

# UNIT_ECONOMICS.md — Estimated Unit Economics

> **Important**: All figures below are **planning estimates and assumptions** for an early-stage deployment, not audited historical financials.

## Monthly Fixed Infrastructure Estimates (Free / Starter Tiers)
| Component | Provider / Plan | Est. Monthly Cost | Notes / Assumptions |
| --- | --- | ---: | --- |
| Frontend Hosting | Vercel Hobby / Pro | $0 – $20 | Free hobby tier suffices initially; Pro ($20/mo) for commercial teams |
| Backend API Hosting | Render Free / Starter | $0 – $7 | Starter ($7/mo) eliminates cold starts for consistent UX |
| Database | Neon PostgreSQL Free / Launch | $0 – $19 | Free tier covers ~0.5 GB storage; ample for tens of thousands of reports |
| Transactional Email | Resend Free / Pro | $0 – $20 | Free covers 3,000 emails/mo (100/day) |
| **Total Fixed (Starter)** | | **~$0 – $66 / mo** | Assumed baseline: **$46/mo** paid starter stack |

## Variable Cost per Analysis
- **AI Natural-Language Extraction**:
  - Using `gpt-4o-mini` ($0.15/1M input, $0.60/1M output) with ~600 input tokens (system prompt + user description) and ~220 output tokens:
    `((600 / 1M) * 0.15) + ((220 / 1M) * 0.60) = $0.000222` per extraction.
  - Even accounting for occasional retries and a conservative **$0.001/extraction** budget assumption, **$5.00/day** funds ~**5,000 extractions/day** (~150,000/mo).
  - Hard daily cap: `DAILY_AI_BUDGET_USD=5` → **max $150/month worst-case AI spend** across the entire platform.
- **Database Storage per Report**: ~4 KB JSONB snapshot + ~1 KB normalized rows = ~5 KB/report (~$0.00001/report).
- **Email per Lead**: ~$0.0007/email on Resend Pro ($20 / 50K emails = $0.0004/email).
- **Estimated Total Variable Cost per Full Saved & Emailed User**: **~$0.002** (well under 1 cent).

## Revenue Assumptions & Gross Margin (Illustrative)
Assuming TokenWise feeds a paid Meterline optimization product or consultation funnel:
- **Example Traffic**: 2,000 analyses/month → ~300 emailed leads (15% lead conversion) → ~15 high-spend qualified teams (`>$1,000/mo` savings).
- **Illustrative Conversion**: 2% of emailed leads (or 6 customers/month) convert to an assumed **$199/mo** monitoring/optimization subscription or equivalent consultation margin.
- **Monthly Revenue (steady-state illustrative 25 active accounts)**: `25 × $199 = $4,975/mo`.
- **Total Monthly COGS (worst-case AI cap + starter infra)**: `$46 fixed + $150 max AI + $4 variable ≈ $200/mo`.
- **Estimated Gross Margin**: `($4,975 - $200) / $4,975 ≈ 96.0%` at steady state (or **negative** during pure free pre-revenue MVP, capped safely at ≤ **$200/mo** downside).

## Why the $5/Day Atomic Cap Matters
Without an atomic cap, a bot flood or accidental loop hitting `POST /api/ai/extract-workload` could exhaust an API balance overnight. Reserving `$0.02` atomically before each LLM call in `usage_limits` caps worst-case exposure at **$5/day** while preserving 100% uptime for manual entry and deterministic analysis.

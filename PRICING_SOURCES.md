# PRICING_SOURCES.md — Verified LLM Pricing Catalogue

Verification Date: **2026-12-22**
All prices are in **USD per 1,000,000 tokens**.
Source of truth in code: `backend/config/pricingCatalogue.js`.

## Verified Models Included in Automated Calculations

| Provider | Model Slug | Tier | Input | Output | Cached Read | Write Mult. | Batch (50% off) | Official Source URL |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| OpenAI | `gpt-4o` | flagship | $2.50 | $10.00 | $1.25 | 1.0× | $1.25 / $5.00 | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4.1` | flagship | $2.00 | $8.00 | $0.50 | 1.0× | $1.00 / $4.00 | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4.1-mini` | mid | $0.40 | $1.60 | $0.10 | 1.0× | $0.20 / $0.80 | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4o-mini` | small | $0.15 | $0.60 | $0.075 | 1.0× | $0.075 / $0.30 | https://openai.com/api/pricing/ |
| OpenAI | `gpt-4.1-nano` | small | $0.10 | $0.40 | $0.03 | 1.0× | $0.05 / $0.20 | https://openai.com/api/pricing/ |
| Anthropic | `claude-opus-5-6` | flagship | $4.00 | $20.00 | $0.20 | 1.25× | $2.00 / $10.00 | https://docs.anthropic.com/en/docs/about-claude/pricing |
| Anthropic | `claude-opus-4-6` | flagship | $5.00 | $25.00 | $0.50 | 1.25× | $2.50 / $12.50 | https://docs.anthropic.com/en/docs/about-claude/pricing |
| Anthropic | `claude-sonnet-5-6` | mid | $2.00 | $10.00 | $0.10 | 1.25× | $1.00 / $5.00 | https://docs.anthropic.com/en/docs/about-claude/pricing |
| Anthropic | `claude-sonnet-4-6` | mid | $3.00 | $15.00 | $0.30 | 1.25× | $1.50 / $7.50 | https://docs.anthropic.com/en/docs/about-claude/pricing |
| Anthropic | `claude-haiku-5-5` (≤100K) | small | $0.10 | $0.50 | $0.01 | 1.25× | $0.05 / $0.25 | https://docs.anthropic.com/en/docs/about-claude/pricing |
| Google Gemini | `gemini-2.5-pro` (≤200K) | flagship | $1.25 | $10.00 | $0.125 | 1.0× | $0.625 / $5.00 | https://ai.google.dev/gemini-api/docs/pricing |
| Google Gemini | `gemini-2.5-flash` | mid | $0.30 | $2.50 | $0.03 | 1.0× | $0.15 / $1.25 | https://ai.google.dev/gemini-api/docs/pricing |
| Google Gemini | `gemini-2.5-flash-lite` | small | $0.10 | $0.40 | $0.01 | 1.0× | $0.05 / $0.20 | https://ai.google.dev/gemini-api/docs/pricing |
| Mistral AI | `mistral-large-4` | flagship | $0.70 | $2.10 | $0.07 | 1.0× | $0.35 / $1.05 | https://docs.mistral.ai/getting-started/models/models_overview/ |
| Mistral AI | `codestral-latest` | mid | $0.30 | $0.90 | N/A | 1.0× | $0.15 / $0.45 | https://docs.mistral.ai/getting-started/models/models_overview/ |
| Mistral AI | `mistral-small-4` | small | $0.15 | $0.60 | N/A | 1.0× | $0.075 / $0.30 | https://docs.mistral.ai/getting-started/models/models_overview/ |
| DeepSeek | `deepseek-v4-pro` (Peak) | flagship | $1.32 | $3.96 | $0.044 | 1.0× | N/A | https://api-docs.deepseek.com/quick_start/pricing |
| DeepSeek | `deepseek-v4-flash` (Peak) | small | $0.30 | $1.20 | $0.006 | 1.0× | N/A | https://api-docs.deepseek.com/quick_start/pricing |
| Groq | `gpt-oss-120b` | mid | $0.15 | $0.60 | N/A | 1.0× | N/A | https://groq.com/pricing |
| Groq | `gpt-oss-20b` | small | $0.075 | $0.30 | N/A | 1.0× | N/A | https://groq.com/pricing |

## Models Explicitly Excluded (Unverified / Enterprise-Only)

| Provider | Model | Status | Reason |
| --- | --- | --- | --- |
| Groq | `llama-3.3-70b-versatile` | `pricingAvailable: false` | Moved to Enterprise / Contact Sales on Groq (`https://groq.com/pricing`). Never assigned an invented price. |

## Important Pricing Caveats & Assumptions
- **Anthropic Prompt Caching**: Cache writes carry a **1.25×** multiplier for the 5-minute TTL tier. Our caching formula models both cache hits (85%) and misses/writes (15%) with this multiplier.
- **Google Gemini**: Long-context requests (>200K tokens on Pro) incur higher tier pricing; explicit hourly context-cache storage fees are excluded from the per-token estimate.
- **DeepSeek**: Peak-hour rates (weekdays 01:00–04:00 and 06:00–10:00 UTC) are used conservatively; Off-Peak rates are 50% lower.
- **Mistral AI**: Global endpoint rates are used; EU/US regional data-residency endpoints add a ~10% surcharge.
- **Meterline Committed Capacity**: Flat **20%** scenario is a Meterline assignment assumption—**not** a verified live commercial offer.

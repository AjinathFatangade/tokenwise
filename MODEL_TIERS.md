# MODEL_TIERS.md — Quality Tiers, Capabilities & Trade-offs

TokenWise groups verified models into three operational tiers (`flagship`, `mid`, `small`) to safely filter downgrade and routing recommendations based on task complexity and stated quality tolerance.

## Tier Definitions

| Tier | Rank | Representative Models | Strengths | Trade-offs | Best-Fit Tasks |
| --- | :---: | --- | --- | --- | --- |
| **Flagship** | 3 | `gpt-4o`, `gpt-4.1`, `claude-opus-5-6`, `claude-opus-4-6`, `gemini-2.5-pro`, `mistral-large-4`, `deepseek-v4-pro` | Strongest multi-step reasoning, nuanced instruction following, coding, ambiguity handling. | Highest token price and higher latency. | Critical code audits, complex agentic reasoning, legal/financial synthesis. |
| **Mid** | 2 | `gpt-4.1-mini`, `claude-sonnet-5-6`, `claude-sonnet-4-6`, `gemini-2.5-flash`, `codestral-latest`, `gpt-oss-120b` | Strong accuracy-to-cost ratio; handles RAG, multi-turn support, and structured tool use reliably. | Slight drop on hardest edge-case reasoning compared to flagship models. | Customer support, RAG Q&A, content generation, medium-complexity coding. |
| **Small** | 1 | `gpt-4o-mini`, `gpt-4.1-nano`, `claude-haiku-5-5`, `gemini-2.5-flash-lite`, `mistral-small-4`, `deepseek-v4-flash`, `gpt-oss-20b` | Ultra-low cost and lowest latency; great throughput at scale. | Weaker nuance, higher risk on complex multi-constraint instructions without strong prompts. | Classification, triage, extraction, simple summarization, short FAQ responses. |

## Eligibility Matrix Used by `costEngine.js`

Minimum tier rank required before considering a same-provider downgrade:

| Quality Requirement | Simple Tasks (`classification`, `extraction`, `summarization`) | General Tasks (`customer_support`, `rag_qa`, `content_generation`, `other`) | Complex Tasks (`code_generation`, `complex_reasoning`) |
| --- | :---: | :---: | :---: |
| `critical` | Pinned to current model | Pinned to current model | Pinned to current model |
| `high` | Mid (2) | Mid (2) | Flagship (3) |
| `medium` | Small (1) | Mid (2) | Mid (2) |
| `low` | Small (1) | Small (1) | Mid (2) |

## Operational Guidance
- Always evaluate downgraded models against a golden benchmark set of 100–500 real production prompts before shifting 100% of traffic.
- When using Step 4 intelligent routing, pair a fast small model with confidence scoring or schema validation checks that escalate ambiguous requests to the primary tier.
- Official capability overviews: OpenAI Platform Docs, Anthropic Claude Model Overview, Google Gemini API Docs, Mistral AI Model Overview, DeepSeek API Docs, Groq Docs.

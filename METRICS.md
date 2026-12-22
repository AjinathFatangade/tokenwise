# METRICS.md — Product & Engineering Success Metrics

To evaluate whether TokenWise genuinely helps teams uncover LLM savings and feeds qualified Meterline conversations, track the following nine metrics once deployed (respecting privacy—no raw prompts or PII in analytics):

| Metric | Definition & Formula | How to Measure |
| --- | --- | --- |
| **Activation Rate** | % of landing-page visitors who reach `/optimizer` and interact with either manual entry or AI intake. | Frontend event (`optimizer_started`) ÷ unique landing sessions. |
| **Workload Submission Rate** | % of activated users who add and confirm at least one valid workload. | `workload_confirmed` events ÷ `optimizer_started` events. |
| **Report Completion Rate** | % of users with confirmed workloads who click Calculate and receive a dashboard. | Successful `POST /api/cost/analyze` (200) ÷ unique sessions with confirmed workloads. |
| **AI Extraction Success Rate** | % of AI intake requests that pass Zod validation without timeout, budget block, or malformed JSON. | Structured backend log counts: `200` responses ÷ total `POST /api/ai/extract-workload` attempts (excluding `503 AI_NOT_CONFIGURED`). |
| **Average Estimated Savings** | Mean and median sequential monthly savings (`$`) and `%` across saved reports. | SQL aggregate on `reports.monthly_savings` and `reports.savings_percentage`. |
| **Email Conversion Rate** | % of completed analyses where the user opts in to save/email their report. | `COUNT(DISTINCT leads.report_id)` ÷ total completed analyses. |
| **Share Rate** | % of saved reports whose public URL is copied or opened by another visitor. | Frontend `share_link_copied` event + `GET /api/reports/public/:publicId` unique referral views ÷ `COUNT(reports.id)`. |
| **Cost per Analysis** | Average external LLM + infrastructure spend incurred per completed analysis. | `SUM(usage_limits.actual_amount)` + prorated monthly infra ÷ completed analyses. |
| **Error Rate** | % of API requests returning `4xx` (unexpected) or `5xx` statuses. | Render HTTP logs / Express error-handler structured counters grouped by route & status code. |

Keep tracking minimal and privacy-first: never log user email addresses, company names, or raw natural-language workload descriptions inside telemetry events.

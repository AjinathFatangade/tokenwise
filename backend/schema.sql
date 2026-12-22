-- TokenWise — Neon PostgreSQL Schema
-- Run against your Neon PostgreSQL database using psql or `npm run db:migrate`.
-- JavaScript backend accesses all tables strictly via parameterized SQL queries.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Reports: saved cost optimization analyses (public_id is exposed; internal id is never exposed)
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id VARCHAR(32) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL DEFAULT 'LLM Cost Optimization Report',
  current_cost NUMERIC(14, 4) NOT NULL CHECK (current_cost >= 0),
  optimized_cost NUMERIC(14, 4) NOT NULL CHECK (optimized_cost >= 0),
  monthly_savings NUMERIC(14, 4) NOT NULL,
  annual_savings NUMERIC(14, 4) NOT NULL,
  savings_percentage NUMERIC(7, 2) NOT NULL,
  include_committed_capacity BOOLEAN NOT NULL DEFAULT TRUE,
  report_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_public_id ON reports (public_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports (created_at DESC);

-- 2. Workloads: normalized workload rows associated with a saved report
CREATE TABLE IF NOT EXISTS workloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL DEFAULT 'Untitled workload',
  provider VARCHAR(40) NOT NULL,
  model VARCHAR(80) NOT NULL,
  requests_per_month BIGINT NOT NULL CHECK (requests_per_month > 0),
  input_tokens INTEGER NOT NULL CHECK (input_tokens >= 0),
  output_tokens INTEGER NOT NULL CHECK (output_tokens >= 0),
  task_type VARCHAR(60) NOT NULL,
  quality_requirement VARCHAR(20) NOT NULL CHECK (quality_requirement IN ('low', 'medium', 'high', 'critical')),
  repeated_prefix_share NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (repeated_prefix_share >= 0 AND repeated_prefix_share <= 100),
  batch_eligible_share NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (batch_eligible_share >= 0 AND batch_eligible_share <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workloads_report_id ON workloads (report_id);

-- 3. Leads: optional email capture (strictly private, NEVER returned by public report endpoints)
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  email VARCHAR(254) NOT NULL,
  company_name VARCHAR(160),
  role VARCHAR(120),
  spend_band VARCHAR(60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_report_id ON leads (report_id);
CREATE INDEX IF NOT EXISTS idx_leads_email_lower ON leads (LOWER(email));
CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_unique_report_email
  ON leads (report_id, LOWER(email))
  WHERE report_id IS NOT NULL;

-- 4. Price Alerts: subscriptions for users whose current stack is already efficient (< $50/mo savings)
CREATE TABLE IF NOT EXISTS price_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  email VARCHAR(254) NOT NULL,
  providers JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_price_alerts_created_at ON price_alerts (created_at DESC);

-- 5. Usage Limits: atomic daily AI spend cap tracking ($5/day default)
CREATE TABLE IF NOT EXISTS usage_limits (
  id SERIAL PRIMARY KEY,
  usage_date DATE NOT NULL UNIQUE,
  reserved_amount NUMERIC(10, 6) NOT NULL DEFAULT 0 CHECK (reserved_amount >= 0),
  actual_amount NUMERIC(10, 6) NOT NULL DEFAULT 0 CHECK (actual_amount >= 0),
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usage_limits_date ON usage_limits (usage_date);

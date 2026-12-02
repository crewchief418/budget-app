-- Initial PostgreSQL schema for Moran Budget.
-- All records are scoped to a workspace so multi-user support can be added safely later.
CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Moran Budget',
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO workspaces (id,name) VALUES ('00000000-0000-4000-8000-000000000001','Moran Budget') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  source_id text, name text NOT NULL, account_number text, institution text, account_type text, account_class text,
  class_override text, current_balance numeric(14,2) NOT NULL DEFAULT 0, last_balance numeric(14,2),
  last_updated timestamptz, hidden boolean NOT NULL DEFAULT false, show_on_dashboard boolean NOT NULL DEFAULT false,
  alert_status text, sort_order integer, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(workspace_id,name)
);
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL, group_name text, category_type text NOT NULL DEFAULT 'Expense',
  hide_from_reports boolean NOT NULL DEFAULT false, sort_order integer, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(workspace_id,name)
);
CREATE TABLE IF NOT EXISTS category_budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE CASCADE, month_start date NOT NULL,
  amount numeric(14,2) NOT NULL DEFAULT 0, UNIQUE(category_id,month_start)
);
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  source_id text, transaction_date date NOT NULL, description text NOT NULL DEFAULT '',
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL, category_name text, amount numeric(14,2) NOT NULL DEFAULT 0,
  account_id uuid REFERENCES accounts(id) ON DELETE SET NULL, account_name text, account_number text, institution text,
  transaction_id text, account_source_id text, full_description text, date_added timestamptz,
  category_hint text, categorized_by text, categorized_at timestamptz, source text, import_tag text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS transactions_source_id_uq ON transactions(workspace_id,source_id) WHERE source_id IS NOT NULL AND source_id <> '';
CREATE INDEX IF NOT EXISTS transactions_date_idx ON transactions(workspace_id,transaction_date DESC);
CREATE INDEX IF NOT EXISTS transactions_account_idx ON transactions(workspace_id,account_id,transaction_date DESC);
CREATE INDEX IF NOT EXISTS transactions_category_idx ON transactions(workspace_id,category_id,transaction_date DESC);

CREATE TABLE IF NOT EXISTS scheduled_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL, description text NOT NULL, category_name text, amount numeric(14,2) NOT NULL,
  account_name text, destination_account text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS auto_cat_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  category_name text NOT NULL, description_contains text, account_contains text, institution_contains text,
  amount_min numeric(14,2), amount_max numeric(14,2), priority integer NOT NULL DEFAULT 100, enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS bill_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  first_due_date date, frequency text NOT NULL DEFAULT 'Monthly', description text NOT NULL,
  estimated_amount numeric(14,2) NOT NULL DEFAULT 0, account_name text, category_name text,
  active boolean NOT NULL DEFAULT true, sort_order integer
);
CREATE TABLE IF NOT EXISTS savings_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name text NOT NULL, target_amount numeric(14,2) NOT NULL DEFAULT 0, current_saved numeric(14,2) NOT NULL DEFAULT 0,
  icon text, funding_account text, is_primary boolean NOT NULL DEFAULT false, active boolean NOT NULL DEFAULT true, sort_order integer
);
CREATE TABLE IF NOT EXISTS debt_plan_settings (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  strategy text NOT NULL DEFAULT 'Ranked', monthly_payoff_goal numeric(14,2) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS debt_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  account_name text NOT NULL, interest_rate numeric(8,5) NOT NULL DEFAULT 0, minimum_payment numeric(14,2),
  priority_rank integer, starting_balance numeric(14,2) NOT NULL DEFAULT 0, current_balance numeric(14,2) NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true, source_account_id text, UNIQUE(workspace_id,account_name)
);
CREATE TABLE IF NOT EXISTS balance_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL, account_name text NOT NULL, account_number text, account_source_id text,
  institution text, balance numeric(14,2) NOT NULL, account_type text, account_class text, source text
);
CREATE TABLE IF NOT EXISTS net_worth_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  recorded_at date NOT NULL, total_assets numeric(14,2) NOT NULL DEFAULT 0,
  total_liabilities numeric(14,2) NOT NULL DEFAULT 0, net_worth numeric(14,2) NOT NULL DEFAULT 0,
  UNIQUE(workspace_id,recorded_at)
);
CREATE TABLE IF NOT EXISTS app_settings (
  workspace_id uuid PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  settings jsonb NOT NULL DEFAULT '{"title":"Moran Budget","currency":"USD","theme":"dark","dateFormat":"MM/DD","startWeek":"Sunday","defaultPage":"Dashboard","defaultAccount":"","defaultTransferAccount":"","lowBalance":0,"showCents":true,"rollover":false,"privacyMode":false,"paydayNext":"","paydayFreq":"Bi-Weekly","mobPay":true,"mobGoal":true,"mobNet":true,"mobDebt":true,"mobBill":true}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO app_settings(workspace_id) VALUES ('00000000-0000-4000-8000-000000000001') ON CONFLICT(workspace_id) DO NOTHING;
INSERT INTO debt_plan_settings(workspace_id) VALUES ('00000000-0000-4000-8000-000000000001') ON CONFLICT(workspace_id) DO NOTHING;
CREATE TABLE IF NOT EXISTS import_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  filename text NOT NULL, imported_at timestamptz NOT NULL DEFAULT now(), transactions_count integer NOT NULL DEFAULT 0,
  accounts_count integer NOT NULL DEFAULT 0, categories_count integer NOT NULL DEFAULT 0, details jsonb NOT NULL DEFAULT '{}'::jsonb
);

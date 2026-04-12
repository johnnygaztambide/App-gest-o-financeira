-- =============================================
-- BUG #2 FIX: Create missing tables for hooks
-- =============================================

-- investments table
CREATE TABLE public.investments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'fixed_income',
  invested_amount numeric NOT NULL DEFAULT 0,
  current_amount numeric NOT NULL DEFAULT 0,
  monthly_rate numeric NOT NULL DEFAULT 0,
  purchase_date date,
  maturity_date date,
  notes text,
  color text NOT NULL DEFAULT '#3B82F6',
  icon text NOT NULL DEFAULT 'trending-up',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own investments" ON public.investments FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_investments_updated_at
  BEFORE UPDATE ON public.investments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_investments_user_id ON public.investments(user_id);

-- purchase_plans table
CREATE TABLE public.purchase_plans (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  total_amount numeric NOT NULL DEFAULT 0,
  saved_amount numeric NOT NULL DEFAULT 0,
  target_date date,
  category text NOT NULL DEFAULT 'general',
  color text NOT NULL DEFAULT '#8B5CF6',
  icon text NOT NULL DEFAULT 'shopping-cart',
  linked_reserve_id uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.purchase_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own purchase_plans" ON public.purchase_plans FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_purchase_plans_updated_at
  BEFORE UPDATE ON public.purchase_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_purchase_plans_user_id ON public.purchase_plans(user_id);

-- warranties table
CREATE TABLE public.warranties (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'warranty',
  provider text,
  amount numeric NOT NULL DEFAULT 0,
  purchase_date date,
  expiry_date date NOT NULL,
  notes text,
  color text NOT NULL DEFAULT '#F59E0B',
  linked_vault_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.warranties ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own warranties" ON public.warranties FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_warranties_updated_at
  BEFORE UPDATE ON public.warranties
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_warranties_user_id ON public.warranties(user_id);

-- reconciliation_sessions table
CREATE TABLE public.reconciliation_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  bank_balance numeric NOT NULL DEFAULT 0,
  app_balance numeric NOT NULL DEFAULT 0,
  difference numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reconciliation_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reconciliation_sessions" ON public.reconciliation_sessions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_reconciliation_sessions_user_id ON public.reconciliation_sessions(user_id);

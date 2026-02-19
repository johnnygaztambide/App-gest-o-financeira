
-- =============================================
-- FUNCIONALIDADE 1: Sistema de Reservas
-- =============================================
CREATE TABLE public.reserves (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  icon text NOT NULL DEFAULT 'piggy-bank',
  color text NOT NULL DEFAULT '#8B5CF6',
  current_amount numeric NOT NULL DEFAULT 0,
  target_amount numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reserves ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reserves" ON public.reserves FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.reserve_rules (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  reserve_id uuid NOT NULL REFERENCES public.reserves(id) ON DELETE CASCADE,
  name text NOT NULL,
  rule_type text NOT NULL DEFAULT 'percentage',
  percentage numeric,
  fixed_amount numeric,
  condition_type text DEFAULT 'always',
  condition_value numeric,
  priority integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reserve_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reserve_rules" ON public.reserve_rules FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.reserve_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  reserve_id uuid NOT NULL REFERENCES public.reserves(id) ON DELETE CASCADE,
  transaction_id uuid,
  type text NOT NULL DEFAULT 'deposit',
  amount numeric NOT NULL,
  description text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reserve_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own reserve_transactions" ON public.reserve_transactions FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Trigger updated_at for reserves
CREATE TRIGGER update_reserves_updated_at
  BEFORE UPDATE ON public.reserves
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- FUNCIONALIDADE 4: Diário Financeiro
-- =============================================
CREATE TABLE public.financial_journal (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  mood text NOT NULL DEFAULT 'neutral',
  tags text[] NOT NULL DEFAULT '{}',
  linked_transaction_id uuid,
  linked_category_id uuid,
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.financial_journal ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own journal" ON public.financial_journal FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_financial_journal_updated_at
  BEFORE UPDATE ON public.financial_journal
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- FUNCIONALIDADE 6: Cofre de Dados Financeiros
-- =============================================
CREATE TABLE public.vault_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  fields jsonb NOT NULL DEFAULT '{}',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.vault_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own vault_items" ON public.vault_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_vault_items_updated_at
  BEFORE UPDATE ON public.vault_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- FUNCIONALIDADE 7: Planejamento de Evento/Viagem
-- =============================================
CREATE TABLE public.events (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  icon text NOT NULL DEFAULT '✈️',
  color text NOT NULL DEFAULT '#3B82F6',
  budget numeric NOT NULL DEFAULT 0,
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'planning',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own events" ON public.events FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.event_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  name text NOT NULL,
  estimated numeric NOT NULL DEFAULT 0,
  actual numeric NOT NULL DEFAULT 0,
  transaction_id uuid,
  paid boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own event_items" ON public.event_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- FUNCIONALIDADE 8: Score de Hábitos
-- =============================================
CREATE TABLE public.habit_goals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  weekly_limit numeric NOT NULL DEFAULT 0,
  current_score integer NOT NULL DEFAULT 0,
  streak_weeks integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.habit_goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own habit_goals" ON public.habit_goals FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =============================================
-- FUNCIONALIDADE 9: Relatórios Compartilhados
-- =============================================
CREATE TABLE public.shared_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  month integer NOT NULL,
  year integer NOT NULL,
  show_amounts boolean NOT NULL DEFAULT true,
  show_categories boolean NOT NULL DEFAULT true,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shared_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner manages own shared_reports" ON public.shared_reports FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Public can read shared_reports by token" ON public.shared_reports FOR SELECT USING (expires_at > now());

-- =============================================
-- FUNCIONALIDADE 10: Central de Automações
-- =============================================
CREATE TABLE public.automations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL,
  trigger_type text NOT NULL DEFAULT 'monthly',
  trigger_value text NOT NULL DEFAULT '1',
  action_type text NOT NULL DEFAULT 'notification',
  action_config jsonb NOT NULL DEFAULT '{}',
  enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own automations" ON public.automations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

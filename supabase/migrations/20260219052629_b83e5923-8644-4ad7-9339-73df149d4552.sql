
-- Migration: Admin Panel — Roles, Audit Logs, Platform Settings, Stats Function

-- 1. Enum de roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- 2. Tabela separada de roles (NUNCA no profiles)
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Função security definer — evita recursão RLS
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 4. RLS policies para user_roles
CREATE POLICY "Admins view all roles"
ON public.user_roles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users view own role"
ON public.user_roles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins manage roles"
ON public.user_roles FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Tabela de logs de auditoria
CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  action text NOT NULL,
  target_user_id uuid,
  details jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view audit logs"
ON public.admin_audit_logs FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert audit logs"
ON public.admin_audit_logs FOR INSERT
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 6. Configurações da plataforma
CREATE TABLE public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read settings"
ON public.platform_settings FOR SELECT
USING (true);

CREATE POLICY "Admins manage settings"
ON public.platform_settings FOR ALL
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed de configurações iniciais
INSERT INTO public.platform_settings (key, value, description) VALUES
  ('maintenance_mode', 'false', 'Habilita modo de manutenção na plataforma'),
  ('platform_version', '"1.0.0"', 'Versão atual da plataforma'),
  ('max_free_transactions', '500', 'Limite de transações no plano gratuito'),
  ('max_free_accounts', '5', 'Limite de contas no plano gratuito'),
  ('allow_new_signups', 'true', 'Permite novos cadastros na plataforma');

-- 7. Função security definer para estatísticas de usuários (admin only)
CREATE OR REPLACE FUNCTION public.get_user_stats()
RETURNS TABLE (
  user_id uuid,
  email text,
  full_name text,
  created_at timestamptz,
  transaction_count bigint,
  account_count bigint,
  last_activity date
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id AS user_id,
    au.email,
    p.full_name,
    au.created_at,
    COUNT(DISTINCT t.id) AS transaction_count,
    COUNT(DISTINCT a.id) AS account_count,
    MAX(t.date) AS last_activity
  FROM profiles p
  JOIN auth.users au ON au.id = p.id
  LEFT JOIN transactions t ON t.user_id = p.id
  LEFT JOIN accounts a ON a.user_id = p.id
  GROUP BY p.id, au.email, p.full_name, au.created_at
$$;

-- 8. Função security definer para métricas gerais da plataforma (admin only)
CREATE OR REPLACE FUNCTION public.get_platform_metrics()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_users', (SELECT COUNT(*) FROM profiles),
    'total_transactions', (SELECT COUNT(*) FROM transactions),
    'total_accounts', (SELECT COUNT(*) FROM accounts),
    'total_budgets', (SELECT COUNT(*) FROM budgets),
    'total_goals', (SELECT COUNT(*) FROM goals),
    'total_reserves', (SELECT COUNT(*) FROM reserves),
    'total_cards', (SELECT COUNT(*) FROM credit_cards),
    'total_categories', (SELECT COUNT(*) FROM categories),
    'total_events', (SELECT COUNT(*) FROM events),
    'total_debts', (SELECT COUNT(*) FROM debts),
    'total_habits', (SELECT COUNT(*) FROM habit_goals),
    'total_subscriptions', (SELECT COUNT(*) FROM subscriptions),
    'transactions_this_month', (
      SELECT COUNT(*) FROM transactions
      WHERE date_trunc('month', date::timestamptz) = date_trunc('month', now())
    ),
    'active_users_30d', (
      SELECT COUNT(DISTINCT user_id) FROM transactions
      WHERE date >= CURRENT_DATE - INTERVAL '30 days'
    ),
    'new_users_7d', (
      SELECT COUNT(*) FROM profiles
      WHERE created_at >= now() - INTERVAL '7 days'
    )
  )
$$;

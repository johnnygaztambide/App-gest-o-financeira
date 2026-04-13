-- =============================================
-- INTEGRIDADE: Add missing FKs for auth.users(id)
-- =============================================

-- watchlists
ALTER TABLE public.watchlists
  ADD CONSTRAINT fk_watchlists_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- reserves
ALTER TABLE public.reserves
  ADD CONSTRAINT fk_reserves_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- reserve_rules
ALTER TABLE public.reserve_rules
  ADD CONSTRAINT fk_reserve_rules_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- reserve_transactions
ALTER TABLE public.reserve_transactions
  ADD CONSTRAINT fk_reserve_transactions_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- financial_journal
ALTER TABLE public.financial_journal
  ADD CONSTRAINT fk_financial_journal_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- vault_items
ALTER TABLE public.vault_items
  ADD CONSTRAINT fk_vault_items_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- events
ALTER TABLE public.events
  ADD CONSTRAINT fk_events_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- event_items
ALTER TABLE public.event_items
  ADD CONSTRAINT fk_event_items_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- habit_goals
ALTER TABLE public.habit_goals
  ADD CONSTRAINT fk_habit_goals_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- shared_reports
ALTER TABLE public.shared_reports
  ADD CONSTRAINT fk_shared_reports_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- automations
ALTER TABLE public.automations
  ADD CONSTRAINT fk_automations_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- debts
ALTER TABLE public.debts
  ADD CONSTRAINT fk_debts_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- subscriptions
ALTER TABLE public.subscriptions
  ADD CONSTRAINT fk_subscriptions_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- smart_alerts
ALTER TABLE public.smart_alerts
  ADD CONSTRAINT fk_smart_alerts_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- net_worth_snapshots
ALTER TABLE public.net_worth_snapshots
  ADD CONSTRAINT fk_net_worth_snapshots_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- liabilities
ALTER TABLE public.liabilities
  ADD CONSTRAINT fk_liabilities_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- expense_groups
ALTER TABLE public.expense_groups
  ADD CONSTRAINT fk_expense_groups_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- expense_splits
ALTER TABLE public.expense_splits
  ADD CONSTRAINT fk_expense_splits_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- monthly_digests
ALTER TABLE public.monthly_digests
  ADD CONSTRAINT fk_monthly_digests_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- family_members
ALTER TABLE public.family_members
  ADD CONSTRAINT fk_family_members_user
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- admin_audit_logs (usa admin_id, nao user_id)
ALTER TABLE public.admin_audit_logs
  ADD CONSTRAINT fk_admin_audit_logs_admin
  FOREIGN KEY (admin_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- family_groups (usa owner_id, nao user_id)
ALTER TABLE public.family_groups
  ADD CONSTRAINT fk_family_groups_owner
  FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- =============================================
-- RLS: Enable RLS on admin tables
-- =============================================

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage admin_roles" ON public.admin_roles FOR ALL USING (auth.uid() IN (
  SELECT user_id FROM public.user_admin_roles
));

ALTER TABLE public.user_admin_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage user_admin_roles" ON public.user_admin_roles FOR ALL USING (auth.uid() IN (
  SELECT user_id FROM public.user_admin_roles
));

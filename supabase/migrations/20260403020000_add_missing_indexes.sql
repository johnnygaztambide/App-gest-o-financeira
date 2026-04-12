-- =============================================
-- PERFORMANCE: Add missing indexes for query optimization
-- =============================================

-- debts
CREATE INDEX IF NOT EXISTS idx_debts_user_id ON public.debts(user_id);
CREATE INDEX IF NOT EXISTS idx_debts_created_at ON public.debts(created_at);

-- subscriptions
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_created_at ON public.subscriptions(created_at);

-- events
CREATE INDEX IF NOT EXISTS idx_events_user_id ON public.events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON public.events(created_at);

-- reserves
CREATE INDEX IF NOT EXISTS idx_reserves_user_id ON public.reserves(user_id);
CREATE INDEX IF NOT EXISTS idx_reserves_created_at ON public.reserves(created_at);

-- automations
CREATE INDEX IF NOT EXISTS idx_automations_user_id ON public.automations(user_id);
CREATE INDEX IF NOT EXISTS idx_automations_created_at ON public.automations(created_at);

-- smart_alerts
CREATE INDEX IF NOT EXISTS idx_smart_alerts_user_id ON public.smart_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_smart_alerts_created_at ON public.smart_alerts(created_at);

-- goals
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_created_at ON public.goals(created_at);

-- habit_goals
CREATE INDEX IF NOT EXISTS idx_habit_goals_user_id ON public.habit_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_habit_goals_created_at ON public.habit_goals(created_at);

-- vault_items
CREATE INDEX IF NOT EXISTS idx_vault_items_user_id ON public.vault_items(user_id);
CREATE INDEX IF NOT EXISTS idx_vault_items_created_at ON public.vault_items(created_at);

-- financial_journal
CREATE INDEX IF NOT EXISTS idx_financial_journal_user_id ON public.financial_journal(user_id);
CREATE INDEX IF NOT EXISTS idx_financial_journal_created_at ON public.financial_journal(created_at);

-- expense_groups
CREATE INDEX IF NOT EXISTS idx_expense_groups_user_id ON public.expense_groups(user_id);
CREATE INDEX IF NOT EXISTS idx_expense_groups_created_at ON public.expense_groups(created_at);

-- expense_splits
CREATE INDEX IF NOT EXISTS idx_expense_splits_user_id ON public.expense_splits(user_id);
CREATE INDEX IF NOT EXISTS idx_expense_splits_created_at ON public.expense_splits(created_at);

-- family_groups (uses owner_id instead of user_id)
CREATE INDEX IF NOT EXISTS idx_family_groups_owner_id ON public.family_groups(owner_id);
CREATE INDEX IF NOT EXISTS idx_family_groups_created_at ON public.family_groups(created_at);

-- family_members
CREATE INDEX IF NOT EXISTS idx_family_members_user_id ON public.family_members(user_id);
CREATE INDEX IF NOT EXISTS idx_family_members_created_at ON public.family_members(created_at);

-- net_worth_snapshots
CREATE INDEX IF NOT EXISTS idx_net_worth_snapshots_user_id ON public.net_worth_snapshots(user_id);
CREATE INDEX IF NOT EXISTS idx_net_worth_snapshots_created_at ON public.net_worth_snapshots(created_at);

-- liabilities
CREATE INDEX IF NOT EXISTS idx_liabilities_user_id ON public.liabilities(user_id);
CREATE INDEX IF NOT EXISTS idx_liabilities_created_at ON public.liabilities(created_at);

-- shared_reports
CREATE INDEX IF NOT EXISTS idx_shared_reports_user_id ON public.shared_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_shared_reports_created_at ON public.shared_reports(created_at);

-- monthly_digests
CREATE INDEX IF NOT EXISTS idx_monthly_digests_user_id ON public.monthly_digests(user_id);
CREATE INDEX IF NOT EXISTS idx_monthly_digests_created_at ON public.monthly_digests(created_at);

-- invoice_payments
CREATE INDEX IF NOT EXISTS idx_invoice_payments_user_id ON public.invoice_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_created_at ON public.invoice_payments(created_at);

-- transaction_rules
CREATE INDEX IF NOT EXISTS idx_transaction_rules_user_id ON public.transaction_rules(user_id);
CREATE INDEX IF NOT EXISTS idx_transaction_rules_created_at ON public.transaction_rules(created_at);

-- reserve_rules
CREATE INDEX IF NOT EXISTS idx_reserve_rules_user_id ON public.reserve_rules(user_id);
CREATE INDEX IF NOT EXISTS idx_reserve_rules_created_at ON public.reserve_rules(created_at);

-- reserve_transactions
CREATE INDEX IF NOT EXISTS idx_reserve_transactions_user_id ON public.reserve_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_reserve_transactions_created_at ON public.reserve_transactions(created_at);

-- event_items
CREATE INDEX IF NOT EXISTS idx_event_items_user_id ON public.event_items(user_id);
CREATE INDEX IF NOT EXISTS idx_event_items_created_at ON public.event_items(created_at);

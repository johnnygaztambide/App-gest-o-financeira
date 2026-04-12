-- =============================================
-- BUG #4 FIX: Add missing Foreign Keys
-- =============================================

-- budgets.account_id → accounts(id) ON DELETE CASCADE
ALTER TABLE public.budgets
  ADD CONSTRAINT fk_budgets_account
  FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;

-- subscriptions.category_id → categories(id) ON DELETE SET NULL
ALTER TABLE public.subscriptions
  ADD CONSTRAINT fk_subscriptions_category
  FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE SET NULL;

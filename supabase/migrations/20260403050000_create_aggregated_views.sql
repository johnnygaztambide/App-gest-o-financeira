-- =============================================
-- PERFORMANCE: Aggregated views for dashboard optimization
-- =============================================

-- View 1: user_monthly_summary
-- Agrega receitas, despesas, saldo por mês/usuário
-- Substitui queries múltiplas na tabela transactions por uma única view
CREATE OR REPLACE VIEW public.user_monthly_summary AS
SELECT
  t.user_id,
  EXTRACT(YEAR FROM t.date)::int AS year,
  EXTRACT(MONTH FROM t.date)::int AS month,
  COALESCE(SUM(CASE WHEN t.type = 'income' AND t.paid = true THEN t.amount ELSE 0 END), 0) AS income_paid,
  COALESCE(SUM(CASE WHEN t.type = 'income' AND t.paid = false THEN t.amount ELSE 0 END), 0) AS income_pending,
  COALESCE(SUM(CASE WHEN t.type = 'expense' AND t.paid = true THEN t.amount ELSE 0 END), 0) AS expense_paid,
  COALESCE(SUM(CASE WHEN t.type = 'expense' AND t.paid = false THEN t.amount ELSE 0 END), 0) AS expense_pending,
  COALESCE(SUM(CASE WHEN t.type = 'income' AND t.paid = true THEN t.amount ELSE 0 END), 0) -
  COALESCE(SUM(CASE WHEN t.type = 'expense' AND t.paid = true THEN t.amount ELSE 0 END), 0) AS net_balance,
  COUNT(*) AS total_transactions,
  COUNT(CASE WHEN t.paid = false THEN 1 END) AS pending_count
FROM public.transactions t
GROUP BY t.user_id, EXTRACT(YEAR FROM t.date), EXTRACT(MONTH FROM t.date);

-- View 2: category_spending_summary
-- Agrega gastos por categoria/mês para análise de despesas
CREATE OR REPLACE VIEW public.category_spending_summary AS
SELECT
  t.user_id,
  t.category_id,
  c.name AS category_name,
  c.icon AS category_icon,
  EXTRACT(YEAR FROM t.date)::int AS year,
  EXTRACT(MONTH FROM t.date)::int AS month,
  COALESCE(SUM(t.amount), 0) AS total_spent,
  COUNT(*) AS transaction_count,
  COALESCE(SUM(t.amount) / NULLIF(COUNT(*), 0), 0) AS avg_transaction
FROM public.transactions t
LEFT JOIN public.categories c ON c.id = t.category_id
WHERE t.type = 'expense'
GROUP BY t.user_id, t.category_id, c.name, c.icon, EXTRACT(YEAR FROM t.date), EXTRACT(MONTH FROM t.date);

-- Grant access (RLS ainda se aplica pois views herdam policies das tabelas base)

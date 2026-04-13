-- =============================================
-- OPTIMIZATION: Optimize get_dashboard_summary using aggregated views
-- =============================================

CREATE OR REPLACE FUNCTION public.get_dashboard_summary(
  p_user_id UUID,
  p_year INT,
  p_month INT
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_end_date DATE;
  v_total_balance NUMERIC := 0;
  v_total_savings NUMERIC := 0;
  v_income_paid NUMERIC := 0;
  v_income_pending NUMERIC := 0;
  v_expense_paid NUMERIC := 0;
  v_expense_pending NUMERIC := 0;
  v_pending_count INT := 0;
BEGIN
  v_end_date := (MAKE_DATE(p_year, p_month, 1) + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

  -- Total savings (goals)
  SELECT COALESCE(SUM(current_amount), 0) INTO v_total_savings
  FROM public.goals
  WHERE user_id = p_user_id;

  -- Saldo base das contas
  SELECT COALESCE(SUM(balance), 0) INTO v_total_balance
  FROM public.accounts
  WHERE user_id = p_user_id AND include_in_total = true AND archived = false;

  -- Saldo acumulado com transacoes pagas ate v_end_date
  SELECT
    v_total_balance +
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) -
    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)
  INTO v_total_balance
  FROM public.transactions
  WHERE user_id = p_user_id AND paid = true AND date <= v_end_date;

  -- OTIMIZADA: Usa a view user_monthly_summary
  SELECT
    ms.income_paid,
    ms.income_pending,
    ms.expense_paid,
    ms.expense_pending,
    ms.pending_count
  INTO
    v_income_paid,
    v_income_pending,
    v_expense_paid,
    v_expense_pending,
    v_pending_count
  FROM public.user_monthly_summary ms
  WHERE ms.user_id = p_user_id AND ms.year = p_year AND ms.month = p_month;

  RETURN json_build_object(
    'total_balance', v_total_balance,
    'income', v_income_paid + v_income_pending,
    'expense', v_expense_paid + v_expense_pending,
    'income_paid', v_income_paid,
    'expense_paid', v_expense_paid,
    'income_pending', v_income_pending,
    'expense_pending', v_expense_pending,
    'pending_count', v_pending_count,
    'total_savings', v_total_savings
  );
END;
$$;

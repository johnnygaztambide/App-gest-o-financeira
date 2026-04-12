-- Migration to create Backend systems for Dashboard (RPCs for aggregations)

-- 1. get_dashboard_summary
-- This RPC calculates the core summary widgets for the dashboard.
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
  v_start_date DATE;
  v_end_date DATE;
  v_total_balance NUMERIC := 0;
  v_income NUMERIC := 0;
  v_expense NUMERIC := 0;
  v_income_pending NUMERIC := 0;
  v_expense_pending NUMERIC := 0;
  v_total_savings NUMERIC := 0;
  v_pending_count INT := 0;
BEGIN
  -- Definir inicio e fim do mes
  v_start_date := MAKE_DATE(p_year, p_month, 1);
  v_end_date := (v_start_date + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

  -- Total savings (Metas)
  SELECT COALESCE(SUM(current_amount), 0) INTO v_total_savings
  FROM public.goals
  WHERE user_id = p_user_id;

  -- Total balance: Soma dos saldos iniciais + todas transações até a data
  -- Saldo base das contas (apenas as que contam no total e nao arquivadas)
  SELECT COALESCE(SUM(balance), 0) INTO v_total_balance
  FROM public.accounts
  WHERE user_id = p_user_id AND include_in_total = true AND archived = false;

  -- Considerar todas as transacoes pagas de income/expense ate o final desse mes
  SELECT 
    v_total_balance + 
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) -
    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)
  INTO v_total_balance
  FROM public.transactions
  WHERE user_id = p_user_id AND paid = true AND date <= v_end_date;

  -- Resumo do mes atual
  SELECT 
    COALESCE(SUM(CASE WHEN type = 'income' AND paid = true THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN type = 'expense' AND paid = true THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN type = 'income' AND paid = false THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN type = 'expense' AND paid = false THEN amount ELSE 0 END), 0),
    COUNT(CASE WHEN paid = false THEN 1 END)
  INTO 
    v_income, 
    v_expense, 
    v_income_pending, 
    v_expense_pending,
    v_pending_count
  FROM public.transactions
  WHERE user_id = p_user_id AND date >= v_start_date AND date <= v_end_date;

  -- Retornar um JSON encapsulando todas variaveis
  RETURN json_build_object(
    'total_balance', v_total_balance,
    'income', v_income + v_income_pending,
    'expense', v_expense + v_expense_pending,
    'income_paid', v_income,
    'expense_paid', v_expense,
    'income_pending', v_income_pending,
    'expense_pending', v_expense_pending,
    'pending_count', v_pending_count,
    'total_savings', v_total_savings
  );
END;
$$;


-- 2. get_money_flow
-- This RPC calculates the 6 months bar chart data
CREATE OR REPLACE FUNCTION public.get_money_flow(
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
  v_start_month DATE;
  v_end_month DATE;
  v_result json;
BEGIN
  -- Queremos os ultimos 6 meses (incluindo o atual)
  v_start_month := MAKE_DATE(p_year, p_month, 1) - INTERVAL '5 months';
  v_end_month := (MAKE_DATE(p_year, p_month, 1) + INTERVAL '1 month' - INTERVAL '1 day')::DATE;

  WITH months AS (
    SELECT generate_series(v_start_month, MAKE_DATE(p_year, p_month, 1), '1 month'::interval)::DATE as m_date
  ),
  flow AS (
    SELECT 
      m.m_date,
      to_char(m.m_date, 'Mon') as month_name,
      COALESCE(SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END), 0) as income,
      COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) as expense
    FROM months m
    LEFT JOIN public.transactions t 
      ON t.user_id = p_user_id 
      AND t.date >= m.m_date 
      AND t.date < (m.m_date + INTERVAL '1 month')
    GROUP BY m.m_date
    ORDER BY m.m_date
  )
  SELECT json_agg(json_build_object('month', month_name, 'income', income, 'expense', expense))
  INTO v_result
  FROM flow;

  RETURN v_result;
END;
$$;

-- 3. get_category_comparison
-- This RPC compares expense categories between current month and previous month.
CREATE OR REPLACE FUNCTION public.get_category_comparison(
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
  v_current_start DATE := MAKE_DATE(p_year, p_month, 1);
  v_current_end DATE := (v_current_start + INTERVAL '1 month' - INTERVAL '1 day')::DATE;
  v_prev_start DATE := v_current_start - INTERVAL '1 month';
  v_prev_end DATE := v_current_start - INTERVAL '1 day';
  v_result json;
BEGIN
  WITH prev_month AS (
    SELECT category_id, SUM(amount) as amount 
    FROM public.transactions 
    WHERE user_id = p_user_id AND type = 'expense' AND date >= v_prev_start AND date <= v_prev_end
    GROUP BY category_id
  ),
  cur_month AS (
    SELECT category_id, SUM(amount) as amount 
    FROM public.transactions 
    WHERE user_id = p_user_id AND type = 'expense' AND date >= v_current_start AND date <= v_current_end
    GROUP BY category_id
  )
  SELECT json_agg(
    json_build_object(
      'catId', COALESCE(c.id, p.category_id, cu.category_id),
      'name', COALESCE(c.name, 'Outros'),
      'icon', COALESCE(c.icon, '📦'),
      'prev', COALESCE(p.amount, 0),
      'cur', COALESCE(cu.amount, 0),
      'change', CASE 
                  WHEN COALESCE(p.amount, 0) > 0 THEN ((COALESCE(cu.amount, 0) - p.amount) / p.amount) * 100
                  WHEN COALESCE(cu.amount, 0) > 0 THEN 100
                  ELSE 0
                END
    )
  )
  INTO v_result
  FROM prev_month p
  FULL OUTER JOIN cur_month cu ON p.category_id = cu.category_id
  LEFT JOIN public.categories c ON c.id = COALESCE(p.category_id, cu.category_id)
  WHERE COALESCE(p.amount, 0) > 0 OR COALESCE(cu.amount, 0) > 0;

  RETURN COALESCE(v_result, '[]'::json);
END;
$$;

-- ============================================
-- 4. Triggers to Auto Update Balances
-- ============================================

CREATE OR REPLACE FUNCTION public.update_account_and_card_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- On Delete
    IF TG_OP = 'DELETE' THEN
        -- Updates Account Balance (Only if Paid)
        IF OLD.paid = true AND OLD.account_id IS NOT NULL THEN
            IF OLD.type = 'income' THEN
                UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.account_id;
            ELSIF OLD.type = 'expense' THEN
                UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
            END IF;
        END IF;

        -- Updates Credit Card Used Limit
        IF OLD.card_id IS NOT NULL AND OLD.type = 'expense' THEN
            UPDATE public.credit_cards SET used_limit = used_limit - OLD.amount WHERE id = OLD.card_id;
        END IF;
        RETURN OLD;

    -- On Insert
    ELSIF TG_OP = 'INSERT' THEN
        -- Updates Account Balance (Only if Paid)
        IF NEW.paid = true AND NEW.account_id IS NOT NULL THEN
            IF NEW.type = 'income' THEN
                UPDATE public.accounts SET balance = balance + NEW.amount WHERE id = NEW.account_id;
            ELSIF NEW.type = 'expense' THEN
                UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
            END IF;
        END IF;

        -- Updates Credit Card Used Limit
        IF NEW.card_id IS NOT NULL AND NEW.type = 'expense' THEN
            UPDATE public.credit_cards SET used_limit = used_limit + NEW.amount WHERE id = NEW.card_id;
        END IF;
        RETURN NEW;

    -- On Update
    ELSIF TG_OP = 'UPDATE' THEN
        -- Revert OLD values if it was paid
        IF OLD.paid = true AND OLD.account_id IS NOT NULL THEN
            IF OLD.type = 'income' THEN
                UPDATE public.accounts SET balance = balance - OLD.amount WHERE id = OLD.account_id;
            ELSIF OLD.type = 'expense' THEN
                UPDATE public.accounts SET balance = balance + OLD.amount WHERE id = OLD.account_id;
            END IF;
        END IF;
        -- Revert OLD card values
        IF OLD.card_id IS NOT NULL AND OLD.type = 'expense' THEN
            UPDATE public.credit_cards SET used_limit = used_limit - OLD.amount WHERE id = OLD.card_id;
        END IF;

        -- Apply NEW values if paid
        IF NEW.paid = true AND NEW.account_id IS NOT NULL THEN
            IF NEW.type = 'income' THEN
                UPDATE public.accounts SET balance = balance + NEW.amount WHERE id = NEW.account_id;
            ELSIF NEW.type = 'expense' THEN
                UPDATE public.accounts SET balance = balance - NEW.amount WHERE id = NEW.account_id;
            END IF;
        END IF;
        -- Apply NEW card values
        IF NEW.card_id IS NOT NULL AND NEW.type = 'expense' THEN
            UPDATE public.credit_cards SET used_limit = used_limit + NEW.amount WHERE id = NEW.card_id;
        END IF;

        RETURN NEW;
    END IF;
END;
$$;

DROP TRIGGER IF EXISTS transaction_balance_trigger ON public.transactions;
CREATE TRIGGER transaction_balance_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.transactions
FOR EACH ROW EXECUTE FUNCTION public.update_account_and_card_balance();

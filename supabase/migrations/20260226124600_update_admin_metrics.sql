CREATE OR REPLACE FUNCTION get_platform_metrics()
RETURNS json AS $$
DECLARE
    result json;
    total_users int;
    active_users_30d int;
    new_users_7d int;
    new_users_last_month int;
    new_users_prev_month int;
    total_tx int;
    total_inc numeric;
    total_exp numeric;
    churn_count int;
BEGIN
    SELECT count(*) INTO total_users FROM auth.users;
    SELECT count(DISTINCT user_id) INTO active_users_30d FROM transactions WHERE date >= now() - interval '30 days';
    SELECT count(*) INTO new_users_7d FROM auth.users WHERE created_at >= now() - interval '7 days';
    
    -- Volume Financeiro Global
    SELECT COALESCE(sum(amount), 0) INTO total_inc FROM transactions WHERE type = 'income';
    SELECT COALESCE(sum(amount), 0) INTO total_exp FROM transactions WHERE type = 'expense';
    
    -- Churn (Usuários sem atividade há mais de 30 dias, mas que já tiveram atividade antes)
    SELECT count(*) INTO churn_count 
    FROM auth.users u
    WHERE NOT EXISTS (
        SELECT 1 FROM transactions t 
        WHERE t.user_id = u.id AND t.date >= now() - interval '30 days'
    ) AND EXISTS (
        SELECT 1 FROM transactions t WHERE t.user_id = u.id
    );

    -- MoM Growth (Novos usuários este mês vs mês passado)
    SELECT count(*) INTO new_users_last_month FROM auth.users WHERE created_at >= date_trunc('month', now());
    SELECT count(*) INTO new_users_prev_month FROM auth.users 
    WHERE created_at >= date_trunc('month', now() - interval '1 month') 
    AND created_at < date_trunc('month', now());

    SELECT json_build_object(
        'total_users', total_users,
        'total_transactions', (SELECT count(*) FROM transactions),
        'total_accounts', (SELECT count(*) FROM accounts),
        'total_budgets', (SELECT count(*) FROM budgets),
        'total_goals', (SELECT count(*) FROM goals),
        'total_reserves', (SELECT count(*) FROM reserves),
        'total_cards', (SELECT count(*) FROM credit_cards),
        'total_categories', (SELECT count(*) FROM categories),
        'total_events', (SELECT count(*) FROM events),
        'total_debts', (SELECT count(*) FROM debts),
        'total_habits', (SELECT count(*) FROM habit_goals),
        'total_subscriptions', (SELECT count(*) FROM subscriptions),
        'transactions_this_month', (SELECT count(*) FROM transactions WHERE date >= date_trunc('month', now())),
        'active_users_30d', active_users_30d,
        'new_users_7d', new_users_7d,
        'total_income', total_inc,
        'total_expense', total_exp,
        'churn_rate', CASE WHEN total_users = 0 THEN 0 ELSE (churn_count::numeric / total_users::numeric) * 100 END,
        'mom_growth', CASE WHEN new_users_prev_month = 0 THEN 100 ELSE ((new_users_last_month::numeric - new_users_prev_month::numeric) / new_users_prev_month::numeric) * 100 END
    ) INTO result;

    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

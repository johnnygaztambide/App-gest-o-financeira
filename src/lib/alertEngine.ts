import { supabase } from '@/integrations/supabase/client';
import type { SmartAlert } from '@/hooks/useSmartAlerts';

/**
 * Engine de verificação de alertas inteligentes.
 * Deve ser chamada quando dados relevantes mudam (nova transação, saldo alterado, etc).
 */
export async function checkAlerts(userId: string): Promise<SmartAlert[]> {
  try {
    const { data: alerts, error } = await supabase
      .from('smart_alerts')
      .select('*')
      .eq('user_id', userId)
      .eq('enabled', true);

    if (error) {
      console.error('[AlertEngine] Erro ao buscar alertas:', error.message);
      return [];
    }
    if (!alerts || alerts.length === 0) return [];

    const triggered: SmartAlert[] = [];
    const now = new Date();

    for (const alert of alerts) {
      try {
        // Evitar spam: não disparar mais de uma vez por hora
        if (alert.last_triggered_at) {
          const lastTrigger = new Date(alert.last_triggered_at);
          const hoursSince = (now.getTime() - lastTrigger.getTime()) / (1000 * 60 * 60);
          if (hoursSince < 1) continue;
        }

        const shouldTrigger = await checkCondition(alert, userId);
        if (shouldTrigger) {
          triggered.push(alert);
          await supabase
            .from('smart_alerts')
            .update({ last_triggered_at: now.toISOString() })
            .eq('id', alert.id);
        }
      } catch (err) {
        console.error(`[AlertEngine] Erro ao verificar alerta "${alert.name}":`, err);
      }
    }

    return triggered;
  } catch (err) {
    console.error('[AlertEngine] Erro fatal na engine:', err);
    return [];
  }
}

async function checkCondition(alert: SmartAlert, userId: string): Promise<boolean> {
  const config = alert.config as Record<string, any>;

  switch (alert.type) {
    case 'budget_threshold': {
      const { category_id, threshold } = config || {};
      if (!category_id || !threshold) return false;

      const now = new Date();
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      // Buscar budget da categoria no mês atual (usando month/year)
      const { data: budget } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', userId)
        .eq('category_id', category_id)
        .eq('month', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();

      if (!budget) return false;

      // Buscar gastos da categoria no mês atual
      const startOfMonth = new Date(currentYear, currentMonth - 1, 1).toISOString().split('T')[0];
      const endOfMonth = new Date(currentYear, currentMonth, 0).toISOString().split('T')[0];

      const { data: transactions } = await supabase
        .from('transactions')
        .select('amount')
        .eq('user_id', userId)
        .eq('category_id', category_id)
        .eq('type', 'expense')
        .eq('paid', true)
        .gte('date', startOfMonth)
        .lte('date', endOfMonth);

      const spent = transactions?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
      const planned = Number(budget.planned_amount);
      const thresholdPct = Number(threshold) / 100;

      return spent >= planned * thresholdPct;
    }

    case 'account_balance': {
      const { account_id, min_balance } = config || {};
      if (!account_id || min_balance === undefined) return false;

      const { data: account } = await supabase
        .from('accounts')
        .select('balance')
        .eq('id', account_id)
        .single();

      if (!account) return false;
      return Number(account.balance) < Number(min_balance);
    }

    case 'large_transaction': {
      const { amount } = config || {};
      if (!amount) return false;

      const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();

      const { data: txs } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', userId)
        .eq('type', 'expense')
        .gte('created_at', thirtyMinAgo)
        .filter('amount', 'gte', String(amount))
        .limit(1);

      return (txs?.length || 0) > 0;
    }

    case 'goal_no_deposit': {
      const { goal_id, days } = config || {};
      if (!days) return false;

      const cutoff = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);

      if (goal_id) {
        // Verificar meta específica
        const { data: goal } = await supabase
          .from('goals')
          .select('current_amount, updated_at')
          .eq('id', goal_id)
          .eq('user_id', userId)
          .single();

        if (!goal) return false;
        if (Number(goal.current_amount) <= 0) return true; // nunca aportou
        return new Date(goal.updated_at) < cutoff;
      }

      // Se não tem goal_id, verificar TODAS as metas do usuário
      const { data: goals } = await supabase
        .from('goals')
        .select('id, name, current_amount, updated_at')
        .eq('user_id', userId);

      if (!goals) return false;
      return goals.some(g => {
        if (Number(g.current_amount) <= 0) return true;
        return new Date(g.updated_at) < cutoff;
      });
    }

    default:
      return false;
  }
}

/**
 * Gera notificações para alertas disparados.
 */
export function generateAlertNotifications(triggeredAlerts: SmartAlert[]): Array<{
  id: string;
  type: 'warning' | 'info';
  title: string;
  description: string;
}> {
  return triggeredAlerts.map(alert => {
    const config = alert.config as Record<string, any>;

    switch (alert.type) {
      case 'budget_threshold':
        return { id: `alert_${alert.id}`, type: 'warning' as const, title: `Orçamento atingido: ${alert.name}`, description: `Gasto atingiu ${config.threshold}% do orçamento` };
      case 'account_balance':
        return { id: `alert_${alert.id}`, type: 'warning' as const, title: `Saldo baixo: ${alert.name}`, description: `Saldo abaixo de ${config.min_balance}` };
      case 'large_transaction':
        return { id: `alert_${alert.id}`, type: 'info' as const, title: `Transação grande detectada: ${alert.name}`, description: `Transação acima de ${config.amount}` };
      case 'goal_no_deposit':
        return { id: `alert_${alert.id}`, type: 'info' as const, title: `Meta sem aporte: ${alert.name}`, description: `Meta sem depósito há ${config.days} dias` };
      default:
        return { id: `alert_${alert.id}`, type: 'info' as const, title: alert.name, description: 'Alerta disparado' };
    }
  });
}

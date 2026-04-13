import { supabase } from '@/integrations/supabase/client';
import type { Automation } from '@/hooks/useAutomations';

/**
 * Motor de execução de automações.
 * Deve ser chamado periodicamente (ex: a cada 5 min) ou no mount do app.
 */
export async function executeAutomations(userId: string) {
  try {
    const { data: automations, error } = await supabase
      .from('automations')
      .select('*')
      .eq('user_id', userId)
      .eq('enabled', true);

    if (error) {
      console.error('[Automation] Erro ao buscar automações:', error.message);
      return;
    }
    if (!automations || automations.length === 0) return;

    const now = new Date();
    const toRun: Automation[] = [];

    for (const auto of automations) {
      try {
        const shouldRun = await checkTrigger(auto, now);
        if (shouldRun) toRun.push(auto);
      } catch (err) {
        console.error(`[Automation] Erro ao verificar trigger "${auto.name}":`, err);
      }
    }

    for (const auto of toRun) {
      try {
        await executeAction(auto);
        // Só atualizar last_run_at se a ação succeeded
        await supabase
          .from('automations')
          .update({ last_run_at: now.toISOString() })
          .eq('id', auto.id);
      } catch (err) {
        console.error(`[Automation] Erro ao executar "${auto.name}":`, err);
        // NÃO atualizar last_run_at — tentará novamente na próxima rodada
      }
    }
  } catch (err) {
    console.error('[Automation] Erro fatal na engine:', err);
  }
}

async function checkTrigger(auto: Automation, now: Date): Promise<boolean> {
  // Se já rodou hoje, não rodar novamente (exceto balance_below que é stateless mas agora verifica saldo)
  if (auto.last_run_at) {
    const lastRun = new Date(auto.last_run_at);
    if (now.toDateString() === lastRun.toDateString()) {
      return false;
    }
  }

  switch (auto.trigger_type) {
    case 'day_of_month': {
      const day = Number(auto.trigger_value);
      return now.getDate() === day;
    }
    case 'day_of_week': {
      const dayOfWeek = Number(auto.trigger_value);
      return now.getDay() === dayOfWeek;
    }
    case 'balance_below': {
      // threshold pode estar em action_config ou trigger_value
      const config = auto.action_config as Record<string, any>;
      const accountId = config?.account_id;
      const threshold = config?.threshold !== undefined ? config?.threshold : Number(auto.trigger_value);

      if (!accountId || threshold === undefined || isNaN(threshold)) return false;

      // Verificar saldo atual da conta
      const { data: account } = await supabase
        .from('accounts')
        .select('balance')
        .eq('id', accountId)
        .single();

      if (!account) return false;
      return Number(account.balance) < Number(threshold);
    }
    case 'monthly': {
      // Rodar uma vez por mês — verificar se já rodou neste mês
      if (auto.last_run_at) {
        const lastRun = new Date(auto.last_run_at);
        if (lastRun.getMonth() === now.getMonth() && lastRun.getFullYear() === now.getFullYear()) {
          return false;
        }
      }
      return true;
    }
    default:
      return false;
  }
}

async function executeAction(auto: Automation) {
  try {
    switch (auto.action_type) {
      case 'reserve_transfer': {
        const config = auto.action_config as Record<string, any>;
        const { reserve_id, amount } = config || {};
        if (!reserve_id || !amount) return;
        await supabase.from('reserve_transactions').insert({
          reserve_id,
          amount: Number(amount),
          type: 'deposit',
          date: new Date().toISOString().split('T')[0],
          description: `Automação: ${auto.name}`,
          user_id: auto.user_id,
        });
        break;
      }
      case 'notification': {
        const config = auto.action_config as Record<string, any>;
        const { message, title } = config || {};
        console.log(`[Automation] ${title || auto.name}: ${message || 'Automação executada'}`);
        break;
      }
      case 'create_transaction': {
        const config = auto.action_config as Record<string, any>;
        const { type, amount, description, category_id, account_id } = config || {};
        if (!type || !amount || !description) return;
        await supabase.from('transactions').insert({
          user_id: auto.user_id,
          type,
          amount: Number(amount),
          description,
          date: new Date().toISOString().split('T')[0],
          category_id: category_id || null,
          account_id: account_id || null,
          paid: true,
        });
        break;
      }
      case 'balance_below': {
        // A verificação já foi feita no checkTrigger — apenas log
        const config = auto.action_config as Record<string, any>;
        const { account_id } = config || {};
        if (!account_id) return;
        const { data: account } = await supabase
          .from('accounts')
          .select('balance, name')
          .eq('id', account_id)
          .single();
        if (account) {
          console.log(`[Automation] Saldo baixo: ${account.name} = ${account.balance}`);
        }
        break;
      }
    }
  } catch (err) {
    console.error(`[Automation] Erro na ação ${auto.action_type}:`, err);
    throw err;
  }
}

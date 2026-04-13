import { supabase } from '@/integrations/supabase/client';

export interface SettingsBackup {
  version: string;
  exportedAt: string;
  categories: any[];
  budgets: any[];
  automations: any[];
  smart_alerts: any[];
  reserves: any[];
  reserve_rules: any[];
  subscriptions: any[];
  transaction_rules: any[];
  goals: any[];
}

/**
 * Exporta todas configurações do usuário como JSON.
 */
export async function exportSettings(userId: string): Promise<SettingsBackup> {
  const tables = [
    'categories', 'budgets', 'automations', 'smart_alerts',
    'reserves', 'reserve_rules', 'subscriptions', 'transaction_rules', 'goals',
  ] as const;

  const backup: SettingsBackup = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    categories: [],
    budgets: [],
    automations: [],
    smart_alerts: [],
    reserves: [],
    reserve_rules: [],
    subscriptions: [],
    transaction_rules: [],
    goals: [],
  };

  for (const table of tables) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('user_id', userId);

    if (error) {
      console.error(`[Backup] Erro ao exportar ${table}:`, error.message);
    } else {
      // Remover user_id e campos auto para evitar conflitos na importação
      backup[table] = (data || []).map(row => {
        const { user_id, id, created_at, updated_at, ...rest } = row as any;
        return rest;
      });
    }
  }

  return backup;
}

/**
 * Baixa o backup como arquivo JSON.
 */
export function downloadBackup(backup: SettingsBackup) {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const date = new Date().toISOString().split('T')[0];
  a.download = `financaspro_backup_${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Importa configurações de um arquivo JSON.
 */
export async function importSettings(userId: string, file: File): Promise<{ success: number; errors: string[] }> {
  const text = await file.text();
  const backup = JSON.parse(text) as SettingsBackup;

  const results = { success: 0, errors: [] as string[] };

  const tableMap: Record<string, string> = {
    categories: 'categories',
    budgets: 'budgets',
    automations: 'automations',
    smart_alerts: 'smart_alerts',
    reserves: 'reserves',
    reserve_rules: 'reserve_rules',
    subscriptions: 'subscriptions',
    transaction_rules: 'transaction_rules',
    goals: 'goals',
  };

  for (const [key, table] of Object.entries(tableMap)) {
    const items = (backup as any)[key];
    if (!items || !Array.isArray(items)) continue;

    for (const item of items) {
      try {
        const { error } = await supabase
          .from(table)
          .insert({ ...item, user_id: userId });

        if (error) {
          // Se já existe (conflict), tentar update
          if (error.code === '23505' || error.message?.includes('duplicate')) {
            continue;
          }
          results.errors.push(`Erro em ${table}: ${error.message}`);
        } else {
          results.success++;
        }
      } catch (err: any) {
        results.errors.push(`Erro em ${table}: ${err.message}`);
      }
    }
  }

  return results;
}

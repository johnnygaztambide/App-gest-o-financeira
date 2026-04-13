import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface PlatformMetrics {
  total_users: number;
  total_transactions: number;
  total_accounts: number;
  total_budgets: number;
  total_goals: number;
  total_reserves: number;
  total_cards: number;
  total_categories: number;
  total_events: number;
  total_debts: number;
  total_habits: number;
  total_subscriptions: number;
  transactions_this_month: number;
  active_users_30d: number;
  new_users_7d: number;
  total_income: number;
  total_expense: number;
  churn_rate: number;
  mom_growth: number;
}

export const useAdminStats = () => {
  return useQuery({
    queryKey: ['admin-platform-metrics'],
    queryFn: async (): Promise<PlatformMetrics> => {
      const { data, error } = await supabase.rpc('get_platform_metrics');
      if (error) throw error;
      return data as unknown as PlatformMetrics;
    },
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchInterval: 60_000,
  });
};

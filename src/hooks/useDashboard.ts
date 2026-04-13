import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface DashboardSummary {
  total_balance: number;
  income: number;
  expense: number;
  income_paid: number;
  expense_paid: number;
  income_pending: number;
  expense_pending: number;
  pending_count: number;
  total_savings: number;
}

export interface MoneyFlowItem {
  month: string;
  income: number;
  expense: number;
}

export interface CategoryComparisonItem {
  catId: string;
  name: string;
  icon: string;
  prev: number;
  cur: number;
  change: number;
}

export function useDashboardSummary(month: Date) {
  const { user } = useAuth();
  
  const query = useQuery({
    queryKey: ['dashboard_summary', user?.id, month.getFullYear(), month.getMonth() + 1],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_dashboard_summary', {
        p_user_id: user!.id,
        p_year: month.getFullYear(),
        p_month: month.getMonth() + 1
      });
      if (error) throw error;
      return data as DashboardSummary;
    },
    enabled: !!user,
    staleTime: 30 * 1000,          // 30 segundos
    gcTime: 5 * 60 * 1000,          // 5 minutos
  });

  return { data: query.data, isLoading: query.isLoading };
}

export function useMoneyFlow(month: Date) {
  const { user } = useAuth();
  
  const query = useQuery({
    queryKey: ['money_flow', user?.id, month.getFullYear(), month.getMonth() + 1],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_money_flow', {
        p_user_id: user!.id,
        p_year: month.getFullYear(),
        p_month: month.getMonth() + 1
      });
      if (error) throw error;
      return (data || []) as MoneyFlowItem[];
    },
    enabled: !!user,
    staleTime: 30 * 1000,          // 30 segundos
    gcTime: 5 * 60 * 1000,          // 5 minutos
  });

  return { data: query.data, isLoading: query.isLoading };
}

export function useCategoryComparison(month: Date) {
  const { user } = useAuth();
  
  const query = useQuery({
    queryKey: ['category_comparison', user?.id, month.getFullYear(), month.getMonth() + 1],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_category_comparison', {
        p_user_id: user!.id,
        p_year: month.getFullYear(),
        p_month: month.getMonth() + 1
      });
      if (error) throw error;
      return (data || []) as CategoryComparisonItem[];
    },
    enabled: !!user,
    staleTime: 30 * 1000,          // 30 segundos
    gcTime: 5 * 60 * 1000,          // 5 minutos
  });

  return { data: query.data, isLoading: query.isLoading };
}

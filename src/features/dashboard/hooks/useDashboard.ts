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

export interface DashboardComparison {
  current: DashboardSummary;
  previous: DashboardSummary;
  income_change_pct: number | null;
  expense_change_pct: number | null;
  balance_change_pct: number | null;
  savings_change_pct: number | null;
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

const calcChangePct = (current: number, previous: number): number | null => {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
};

export function useDashboardSummary(month: Date) {
  const { user } = useAuth();

  const prevMonth = new Date(month.getFullYear(), month.getMonth() - 1, 1);

  const currentQuery = useQuery({
    queryKey: ['dashboard_summary', user?.id, month.getFullYear(), month.getMonth() + 1],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_dashboard_summary', {
        p_user_id: user!.id,
        p_year: month.getFullYear(),
        p_month: month.getMonth() + 1,
      });
      if (error) throw error;
      return data as DashboardSummary;
    },
    enabled: !!user,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const prevQuery = useQuery({
    queryKey: ['dashboard_summary', user?.id, prevMonth.getFullYear(), prevMonth.getMonth() + 1],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_dashboard_summary', {
        p_user_id: user!.id,
        p_year: prevMonth.getFullYear(),
        p_month: prevMonth.getMonth() + 1,
      });
      if (error) throw error;
      return data as DashboardSummary;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const comparison: DashboardComparison | null =
    currentQuery.data && prevQuery.data
      ? {
          current: currentQuery.data,
          previous: prevQuery.data,
          income_change_pct: calcChangePct(currentQuery.data.income, prevQuery.data.income),
          expense_change_pct: calcChangePct(currentQuery.data.expense, prevQuery.data.expense),
          balance_change_pct: calcChangePct(currentQuery.data.total_balance, prevQuery.data.total_balance),
          savings_change_pct: calcChangePct(currentQuery.data.total_savings, prevQuery.data.total_savings),
        }
      : null;

  return {
    data: currentQuery.data,
    comparison,
    isLoading: currentQuery.isLoading,
  };
}

export function useMoneyFlow(month: Date) {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['money_flow', user?.id, month.getFullYear(), month.getMonth() + 1],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_money_flow', {
        p_user_id: user!.id,
        p_year: month.getFullYear(),
        p_month: month.getMonth() + 1,
      });
      if (error) throw error;
      return (data || []) as MoneyFlowItem[];
    },
    enabled: !!user,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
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
        p_month: month.getMonth() + 1,
      });
      if (error) throw error;
      return (data || []) as CategoryComparisonItem[];
    },
    enabled: !!user,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  return { data: query.data, isLoading: query.isLoading };
}

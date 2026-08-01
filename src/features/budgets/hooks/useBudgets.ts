import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type Budget = Tables<'budgets'>;
export type BudgetInsert = TablesInsert<'budgets'>;

export function useBudgets(month?: Date) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const m = month?.getMonth() ?? new Date().getMonth();
  const y = month?.getFullYear() ?? new Date().getFullYear();

  const query = useQuery({
    queryKey: ['budgets', user?.id, m, y],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*, category:categories(*)')
        .eq('month', m + 1)
        .eq('year', y);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 30 * 1000,          // 30 segundos
    gcTime: 5 * 60 * 1000,          // 5 minutos
  });

  const addBudget = useMutation({
    mutationFn: async (budget: Omit<BudgetInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from('budgets')
        .insert({ ...budget, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  });

  const updateBudget = useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'budgets'> & { id: string }) => {
      const { error } = await supabase.from('budgets').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  });

  const deleteBudget = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('budgets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budgets'] }),
  });

  return {
    budgets: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
    addBudget,
    updateBudget,
    deleteBudget,
  };
}

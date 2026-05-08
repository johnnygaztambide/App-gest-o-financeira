import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type Goal = Tables<'goals'>;
export type GoalInsert = TablesInsert<'goals'>;

export function useGoals() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['goals', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('goals')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Goal[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const addGoal = useMutation({
    mutationFn: async (goal: Omit<GoalInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from('goals')
        .insert({ ...goal, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const updateGoal = useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'goals'> & { id: string }) => {
      const { error } = await supabase.from('goals').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const deleteGoal = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('goals').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  const contribute = useMutation({
    mutationFn: async ({ id, amount }: { id: string; amount: number }) => {
      const goal = query.data?.find(g => g.id === id);
      if (!goal) throw new Error('Meta não encontrada');
      const { error } = await supabase
        .from('goals')
        .update({ current_amount: goal.current_amount + amount })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['goals'] }),
  });

  return {
    goals: query.data ?? [],
    isLoading: query.isLoading,
    addGoal,
    updateGoal,
    deleteGoal,
    contribute,
  };
}

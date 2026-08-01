import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCrud } from '@/shared/hooks/useCrud';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type Goal = Tables<'goals'>;
export type GoalInsert = TablesInsert<'goals'>;

export function useGoals() {
  const queryClient = useQueryClient();

  const crud = useCrud<Goal, GoalInsert, TablesUpdate<'goals'>>({
    table: 'goals',
    queryKey: 'goals',
    order: { column: 'created_at', ascending: false },
  });

  const contribute = useMutation({
    mutationFn: async ({ id, amount }: { id: string; amount: number }) => {
      const goal = crud.data.find(g => g.id === id);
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
    goals: crud.data,
    isLoading: crud.isLoading,
    addGoal: crud.add,
    updateGoal: crud.update,
    deleteGoal: crud.remove,
    contribute,
  };
}
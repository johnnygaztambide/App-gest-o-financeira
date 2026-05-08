import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface HabitGoal {
  id: string;
  user_id: string;
  category_id: string | null;
  name: string;
  weekly_limit: number;
  current_score: number;
  streak_weeks: number;
  created_at: string;
}

export function useHabits() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['habit_goals', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('habit_goals')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as HabitGoal[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addHabit = useMutation({
    mutationFn: async (habit: Omit<HabitGoal, 'id' | 'user_id' | 'created_at' | 'current_score' | 'streak_weeks'>) => {
      const { data, error } = await supabase
        .from('habit_goals')
        .insert({ ...habit, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['habit_goals'] }),
  });

  const updateHabit = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<HabitGoal> & { id: string }) => {
      const { data, error } = await supabase
        .from('habit_goals')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['habit_goals'] }),
  });

  const deleteHabit = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('habit_goals').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['habit_goals'] }),
  });

  return {
    habits: query.data ?? [],
    isLoading: query.isLoading,
    addHabit,
    updateHabit,
    deleteHabit,
  };
}

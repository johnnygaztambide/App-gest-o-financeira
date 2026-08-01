import { useCrud } from '@/shared/hooks/useCrud';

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
  const crud = useCrud<HabitGoal, HabitGoal, Partial<HabitGoal>>({
    table: 'habit_goals',
    queryKey: 'habit_goals',
    order: { column: 'created_at', ascending: true },
  });

  return {
    habits: crud.data,
    isLoading: crud.isLoading,
    isError: crud.isError,
    refetch: crud.refetch,
    addHabit: crud.add,
    updateHabit: crud.update,
    deleteHabit: crud.remove,
  };
}
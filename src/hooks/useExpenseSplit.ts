import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ExpenseGroup {
  id: string;
  user_id: string;
  name: string;
  members: string[];
  color: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseSplit {
  id: string;
  group_id: string;
  user_id: string;
  description: string;
  amount: number;
  paid_by: string;
  participants: string[];
  date: string;
  settled: boolean;
  created_at: string;
}

export function useExpenseSplit() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const groupsQuery = useQuery({
    queryKey: ['expense_groups', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('expense_groups').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map((g: any) => ({ ...g, members: Array.isArray(g.members) ? g.members : [] })) as ExpenseGroup[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const splitsQuery = useQuery({
    queryKey: ['expense_splits', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('expense_splits').select('*').order('date', { ascending: false });
      if (error) throw error;
      return (data ?? []).map((s: any) => ({ ...s, participants: Array.isArray(s.participants) ? s.participants : [] })) as ExpenseSplit[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addGroup = useMutation({
    mutationFn: async (group: Omit<ExpenseGroup, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase.from('expense_groups').insert({ ...group, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense_groups'] }),
  });

  const deleteGroup = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expense_groups').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense_groups'] }),
  });

  const addSplit = useMutation({
    mutationFn: async (split: Omit<ExpenseSplit, 'id' | 'user_id' | 'created_at'>) => {
      const { data, error } = await supabase.from('expense_splits').insert({ ...split, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense_splits'] }),
  });

  const deleteSplit = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expense_splits').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense_splits'] }),
  });

  const settleSplit = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('expense_splits').update({ settled: true }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['expense_splits'] }),
  });

  return {
    groups: groupsQuery.data ?? [],
    splits: splitsQuery.data ?? [],
    isLoading: groupsQuery.isLoading,
    addGroup, deleteGroup, addSplit, deleteSplit, settleSplit,
  };
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Liability {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  due_date: string | null;
  category: string | null;
  color: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NetWorthSnapshot {
  id: string;
  user_id: string;
  date: string;
  assets: number;
  liabilities: number;
  net_worth: number;
  created_at: string;
}

export function useNetWorth() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const liabilitiesQuery = useQuery({
    queryKey: ['liabilities', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('liabilities').select('*').order('amount', { ascending: false });
      if (error) throw error;
      return data as Liability[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const snapshotsQuery = useQuery({
    queryKey: ['net_worth_snapshots', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('net_worth_snapshots').select('*').order('date', { ascending: true }).limit(24);
      if (error) throw error;
      return data as NetWorthSnapshot[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addLiability = useMutation({
    mutationFn: async (liability: Omit<Liability, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase.from('liabilities').insert({ ...liability, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['liabilities'] }),
  });

  const updateLiability = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Liability> & { id: string }) => {
      const { data, error } = await supabase.from('liabilities').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['liabilities'] }),
  });

  const deleteLiability = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('liabilities').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['liabilities'] }),
  });

  const saveSnapshot = useMutation({
    mutationFn: async (snapshot: Omit<NetWorthSnapshot, 'id' | 'user_id' | 'created_at'>) => {
      const { data, error } = await supabase.from('net_worth_snapshots').insert({ ...snapshot, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['net_worth_snapshots'] }),
  });

  return {
    liabilities: liabilitiesQuery.data ?? [],
    snapshots: snapshotsQuery.data ?? [],
    isLoading: liabilitiesQuery.isLoading || snapshotsQuery.isLoading,
    addLiability, updateLiability, deleteLiability, saveSnapshot,
  };
}

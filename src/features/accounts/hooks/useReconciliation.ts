import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface ReconciliationSession {
  id: string;
  user_id: string;
  account_id: string;
  period_start: string;
  period_end: string;
  bank_balance: number;
  app_balance: number;
  difference: number;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface FamilyGroup {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
  family_members: FamilyMember[];
}

export interface FamilyMember {
  id: string;
  group_id: string;
  user_id: string;
  email: string;
  role: string;
  joined_at: string | null;
  share_transactions: boolean;
  share_accounts: boolean;
  status: string;
  created_at: string;
}

export function useReconciliation() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const userId = session?.user?.id;

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['reconciliation_sessions', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('reconciliation_sessions').select('*').eq('user_id', userId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data as ReconciliationSession[];
    },
    staleTime: 15 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const saveSession = useMutation({
    mutationFn: async (payload: Omit<ReconciliationSession, 'id' | 'user_id' | 'created_at'>) => {
      const { data, error } = await supabase.from('reconciliation_sessions').insert({ ...payload, user_id: userId! }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reconciliation_sessions'] }),
  });

  return { sessions, isLoading, saveSession };
}

export function useFamilyGroups() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const userId = session?.user?.id;

  const { data: group = null, isLoading } = useQuery({
    queryKey: ['family_group', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: owned } = await supabase.from('family_groups').select('*, family_members(*)').eq('owner_id', userId!).maybeSingle();
      if (owned) return owned as FamilyGroup;
      const { data: membership } = await supabase.from('family_members').select('group_id').eq('user_id', userId!).eq('status', 'accepted').maybeSingle();
      if (membership) {
        const { data: memberGroup } = await supabase.from('family_groups').select('*, family_members(*)').eq('id', membership.group_id).maybeSingle();
        return memberGroup as FamilyGroup;
      }
      return null;
    },
    staleTime: 15 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const createGroup = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase.from('family_groups').insert({ name, owner_id: userId! }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['family_group'] }),
  });

  const inviteMember = useMutation({
    mutationFn: async ({ groupId, email, role }: { groupId: string; email: string; role: string }) => {
      const { data, error } = await supabase.from('family_members').insert({
        group_id: groupId, user_id: userId!, email, role, status: 'pending',
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['family_group'] }),
  });

  const updateMember = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string; share_transactions?: boolean; share_accounts?: boolean; role?: string }) => {
      const { error } = await supabase.from('family_members').update(payload).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['family_group'] }),
  });

  const removeMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('family_members').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['family_group'] }),
  });

  return { group, isLoading, createGroup, inviteMember, updateMember, removeMember };
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { Json } from '@/integrations/supabase/types';

export interface Automation {
  id: string;
  user_id: string;
  name: string;
  trigger_type: 'day_of_month' | 'day_of_week' | 'balance_below' | 'monthly';
  trigger_value: string;
  action_type: 'reserve_transfer' | 'notification' | 'create_transaction' | 'balance_below';
  action_config: Json;
  enabled: boolean;
  last_run_at: string | null;
  created_at: string;
}

export function useAutomations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['automations', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('automations')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Automation[];
    },
    enabled: !!user,
    staleTime: 30 * 1000,          // 30 segundos
    gcTime: 5 * 60 * 1000,          // 5 minutos
  });

  const addAutomation = useMutation({
    mutationFn: async (automation: { name: string; trigger_type: string; trigger_value: string; action_type: string; action_config: Json; enabled: boolean }) => {
      const { data, error } = await supabase
        .from('automations')
        .insert([{ ...automation, user_id: user!.id }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['automations'] }),
  });

  const updateAutomation = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; trigger_type?: string; trigger_value?: string; action_type?: string; action_config?: Json; enabled?: boolean }) => {
      const { data, error } = await supabase
        .from('automations')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['automations'] }),
  });

  const deleteAutomation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('automations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['automations'] }),
  });

  const toggleAutomation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('automations')
        .update({ enabled })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['automations'] }),
  });

  return {
    automations: query.data ?? [],
    isLoading: query.isLoading,
    addAutomation,
    updateAutomation,
    deleteAutomation,
    toggleAutomation,
  };
}

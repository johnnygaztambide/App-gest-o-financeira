import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SmartAlert {
  id: string;
  user_id: string;
  name: string;
  type: string;
  config: Record<string, any>;
  enabled: boolean;
  last_triggered_at: string | null;
  created_at: string;
}

export function useSmartAlerts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['smart_alerts', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('smart_alerts').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as SmartAlert[];
    },
    enabled: !!user,
    staleTime: 15 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addAlert = useMutation({
    mutationFn: async (alert: Omit<SmartAlert, 'id' | 'user_id' | 'last_triggered_at' | 'created_at'>) => {
      const { data, error } = await supabase.from('smart_alerts').insert({ ...alert, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['smart_alerts'] }),
  });

  const updateAlert = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SmartAlert> & { id: string }) => {
      const { data, error } = await supabase.from('smart_alerts').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['smart_alerts'] }),
  });

  const deleteAlert = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('smart_alerts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['smart_alerts'] }),
  });

  return { alerts: query.data ?? [], isLoading: query.isLoading, addAlert, updateAlert, deleteAlert };
}

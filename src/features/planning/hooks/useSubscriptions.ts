import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Subscription {
  id: string;
  user_id: string;
  name: string;
  amount: number;
  frequency: string;
  next_billing_date: string | null;
  category_id: string | null;
  active: boolean;
  color: string | null;
  icon: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function useSubscriptions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['subscriptions', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('subscriptions').select('*').order('amount', { ascending: false });
      if (error) throw error;
      return data as Subscription[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const addSubscription = useMutation({
    mutationFn: async (sub: Omit<Subscription, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase.from('subscriptions').insert({ ...sub, user_id: user!.id }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
  });

  const updateSubscription = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Subscription> & { id: string }) => {
      const { data, error } = await supabase.from('subscriptions').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
  });

  const deleteSubscription = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('subscriptions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
  });

  return { subscriptions: query.data ?? [], isLoading: query.isLoading, addSubscription, updateSubscription, deleteSubscription };
}

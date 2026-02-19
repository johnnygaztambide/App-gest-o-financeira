import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface PurchasePlan {
  id: string;
  user_id: string;
  name: string;
  total_amount: number;
  saved_amount: number;
  target_date: string;
  category: string;
  color: string;
  icon: string;
  linked_reserve_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function usePurchasePlans() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const userId = session?.user?.id;

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['purchase_plans', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await db.from('purchase_plans').select('*').eq('user_id', userId!).order('target_date', { ascending: true });
      if (error) throw error;
      return data as PurchasePlan[];
    },
  });

  const addPlan = useMutation({
    mutationFn: async (payload: Omit<PurchasePlan, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await db.from('purchase_plans').insert({ ...payload, user_id: userId! }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase_plans'] }),
  });

  const updatePlan = useMutation({
    mutationFn: async ({ id, ...payload }: Partial<PurchasePlan> & { id: string }) => {
      const { data, error } = await db.from('purchase_plans').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase_plans'] }),
  });

  const deletePlan = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('purchase_plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase_plans'] }),
  });

  return { plans, isLoading, addPlan, updatePlan, deletePlan };
}

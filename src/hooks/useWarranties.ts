import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { differenceInDays } from 'date-fns';

export interface Warranty {
  id: string;
  user_id: string;
  name: string;
  type: 'warranty' | 'insurance';
  provider: string | null;
  amount: number;
  purchase_date: string | null;
  expiry_date: string;
  notes: string | null;
  color: string;
  linked_vault_id: string | null;
  created_at: string;
  updated_at: string;
}

export type WarrantyStatus = 'valid' | 'expiring_soon' | 'expired';

export function getWarrantyStatus(expiry_date: string): WarrantyStatus {
  const days = differenceInDays(new Date(expiry_date), new Date());
  if (days < 0) return 'expired';
  if (days <= 30) return 'expiring_soon';
  return 'valid';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function useWarranties() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const userId = session?.user?.id;

  const { data: warranties = [], isLoading } = useQuery({
    queryKey: ['warranties', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await db.from('warranties').select('*').eq('user_id', userId!).order('expiry_date', { ascending: true });
      if (error) throw error;
      return data as Warranty[];
    },
  });

  const addWarranty = useMutation({
    mutationFn: async (payload: Omit<Warranty, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await db.from('warranties').insert({ ...payload, user_id: userId! }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['warranties'] }),
  });

  const updateWarranty = useMutation({
    mutationFn: async ({ id, ...payload }: Partial<Warranty> & { id: string }) => {
      const { data, error } = await db.from('warranties').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['warranties'] }),
  });

  const deleteWarranty = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('warranties').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['warranties'] }),
  });

  const expiringSoon = warranties.filter(w => getWarrantyStatus(w.expiry_date) === 'expiring_soon');
  const expired = warranties.filter(w => getWarrantyStatus(w.expiry_date) === 'expired');

  return { warranties, isLoading, addWarranty, updateWarranty, deleteWarranty, expiringSoon, expired };
}

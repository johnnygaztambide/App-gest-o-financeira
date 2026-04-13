import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type VaultCategory = 'bank_account' | 'card' | 'pix' | 'password' | 'other';

export interface VaultItem {
  id: string;
  user_id: string;
  title: string;
  category: VaultCategory;
  fields: Record<string, string>;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function useVault() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['vault_items', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vault_items')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as VaultItem[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addItem = useMutation({
    mutationFn: async (item: Omit<VaultItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('vault_items')
        .insert({ ...item, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vault_items'] }),
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<VaultItem> & { id: string }) => {
      const { data, error } = await supabase
        .from('vault_items')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vault_items'] }),
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('vault_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vault_items'] }),
  });

  return {
    items: query.data ?? [],
    isLoading: query.isLoading,
    addItem,
    updateItem,
    deleteItem,
  };
}

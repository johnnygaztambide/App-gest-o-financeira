import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCrud } from '@/shared/hooks/useCrud';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type Account = Tables<'accounts'>;
export type AccountInsert = TablesInsert<'accounts'>;
export type AccountUpdate = TablesUpdate<'accounts'>;

export function useAccounts() {
  const queryClient = useQueryClient();

  const crud = useCrud<Account, AccountInsert, AccountUpdate>({
    table: 'accounts',
    queryKey: 'accounts',
    order: { column: 'sort_order', ascending: true },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  const toggleFavorite = useMutation({
    mutationFn: async ({ id, is_favorite }: { id: string; is_favorite: boolean }) => {
      const { error } = await supabase
        .from('accounts')
        .update({ is_favorite })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['accounts'] }),
  });

  return {
    accounts: crud.data,
    isLoading: crud.isLoading,
    addAccount: crud.add,
    updateAccount: crud.update,
    deleteAccount: crud.remove,
    toggleFavorite,
  };
}
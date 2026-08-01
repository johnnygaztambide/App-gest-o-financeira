import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type Transaction = Tables<'transactions'>;
export type TransactionInsert = TablesInsert<'transactions'>;
export type TransactionUpdate = TablesUpdate<'transactions'>;

/**
 * Hook central de transacoes com polling agressivo.
 *
 * A cada 2 segundos o React Query verifica se ha transacoes novas.
 * Isto garante que mudancas feitas pelo MCP/Edge Functions aparecem
 * em menos de 2 segundos, sem necessidade de F5.
 */
export function useTransactions(month?: Date) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['transactions', user?.id, month?.getMonth(), month?.getFullYear()],
    queryFn: async () => {
      let q = supabase.from('transactions').select('*, category:categories(*)');

      if (month) {
        const start = new Date(month.getFullYear(), month.getMonth(), 1).toISOString().split('T')[0];
        const end = new Date(month.getFullYear(), month.getMonth() + 1, 0).toISOString().split('T')[0];
        q = q.gte('date', start).lte('date', end);
      }

      const { data, error } = await q.order('date', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 1_000,                // 1s — agressivo
    gcTime: 5 * 60 * 1000,
    refetchInterval: 2_000,          // Polling a cada 2s
    refetchOnWindowFocus: true,
  });

  // Query para histórico recente (últimas 200 transações) — usado para sugestões e regras
  // Não busca tudo para evitar sobrecarga em contas com histórico longo
const allTransactionsQuery = useQuery({
    queryKey: ['transactions_all', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, category:categories(*)')
        .order('date', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 2_000,
    gcTime: 10 * 60 * 1000,
    refetchInterval: 3_000,
  });

  const addTransaction = useMutation({
    mutationFn: async (tx: Omit<TransactionInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from('transactions')
        .insert({ ...tx, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
      queryClient.invalidateQueries({ queryKey: ['money_flow'] });
    },
  });

  const updateTransaction = useMutation({
    mutationFn: async ({ id, ...updates }: TransactionUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from('transactions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
      queryClient.invalidateQueries({ queryKey: ['money_flow'] });
    },
  });

  const deleteTransaction = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
      queryClient.invalidateQueries({ queryKey: ['money_flow'] });
    },
  });

  const togglePaid = useMutation({
    mutationFn: async ({ id, paid }: { id: string; paid: boolean }) => {
      const { error } = await supabase
        .from('transactions')
        .update({ paid })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_summary'] });
    },
  });

  const duplicateTransaction = useMutation({
    mutationFn: async (tx: Transaction) => {
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user!.id,
          type: tx.type,
          description: tx.description,
          amount: tx.amount,
          date: new Date().toISOString().split('T')[0],
          category_id: tx.category_id,
          account_id: tx.account_id,
          card_id: tx.card_id,
          paid: false,
          is_recurring: false,
          notes: tx.notes,
          tags: tx.tags,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['credit_cards'] });
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });

  const bulkUpdateCategory = useMutation({
    mutationFn: async ({ ids, categoryId }: { ids: string[]; categoryId: string }) => {
      const { error } = await supabase
        .from('transactions')
        .update({ category_id: categoryId })
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
    },
  });

  const bulkAddTag = useMutation({
    mutationFn: async ({ ids, tag }: { ids: string[]; tag: string }) => {
      // Fetch current tags for all selected transactions in one query
      const { data, error: fetchError } = await supabase
        .from('transactions')
        .select('id, tags')
        .in('id', ids);
      if (fetchError) throw fetchError;

      // Build individual updates only for rows that don't already have the tag
      const updates = (data || [])
        .filter(tx => !(tx.tags || []).includes(tag))
        .map(tx => ({ id: tx.id, tags: [...(tx.tags || []), tag] }));

      // Execute all updates in parallel
      await Promise.all(
        updates.map(({ id, tags }) =>
          supabase.from('transactions').update({ tags }).eq('id', id)
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
    },
  });

  const bulkTogglePaid = useMutation({
    mutationFn: async ({ ids, paid }: { ids: string[]; paid: boolean }) => {
      const { error } = await supabase
        .from('transactions')
        .update({ paid })
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
    },
  });

  const bulkDelete = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });

  const reverseTransaction = useMutation({
    mutationFn: async (tx: Transaction) => {
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user!.id,
          type: tx.type === 'income' ? 'expense' : 'income',
          description: `Estorno: ${tx.description}`,
          amount: tx.amount,
          date: new Date().toISOString().split('T')[0],
          category_id: tx.category_id,
          account_id: tx.account_id,
          card_id: tx.card_id,
          paid: true,
          is_recurring: false,
          notes: `Estorno do lançamento de ${tx.date}`,
          tags: tx.tags ? [...tx.tags, 'estorno'] : ['estorno'],
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions_all'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });

  return {
    transactions: query.data ?? [],
    allTransactions: allTransactionsQuery.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    togglePaid,
    duplicateTransaction,
    bulkUpdateCategory,
    bulkAddTag,
    bulkTogglePaid,
    bulkDelete,
    reverseTransaction,
  };
}

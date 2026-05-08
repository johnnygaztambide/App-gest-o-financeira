import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tables, TablesInsert } from '@/integrations/supabase/types';

export type TransactionRule = Tables<'transaction_rules'>;
export type TransactionRuleInsert = TablesInsert<'transaction_rules'>;

export function useTransactionRules() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['transaction_rules', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transaction_rules')
        .select('*, category:categories(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const addRule = useMutation({
    mutationFn: async (rule: Omit<TransactionRuleInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from('transaction_rules')
        .insert({ ...rule, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transaction_rules'] }),
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transaction_rules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transaction_rules'] }),
  });

  const applyRulesRetroactively = useMutation({
    mutationFn: async () => {
      if (!query.data || query.data.length === 0) return 0;
      let totalUpdated = 0;

      for (const rule of query.data) {
        const { data: matchingTxs, error: fetchErr } = await supabase
          .from('transactions')
          .select('id')
          .eq('user_id', user!.id)
          .ilike('description', `%${rule.match_description}%`);
        if (fetchErr) throw fetchErr;

        if (matchingTxs && matchingTxs.length > 0) {
          const updates: Record<string, any> = {};
          if (rule.assign_category_id) updates.category_id = rule.assign_category_id;
          if (rule.assign_tags && rule.assign_tags.length > 0) updates.tags = rule.assign_tags;

          if (Object.keys(updates).length > 0) {
            for (const tx of matchingTxs) {
              await supabase.from('transactions').update(updates).eq('id', tx.id);
              totalUpdated++;
            }
          }
        }
      }
      return totalUpdated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });

  // Match a description against rules
  const findMatchingRule = (description: string) => {
    if (!query.data || !description) return null;
    const lower = description.toLowerCase();
    return query.data.find(rule => lower.includes(rule.match_description.toLowerCase())) || null;
  };

  return {
    rules: query.data ?? [],
    isLoading: query.isLoading,
    addRule,
    deleteRule,
    applyRulesRetroactively,
    findMatchingRule,
  };
}

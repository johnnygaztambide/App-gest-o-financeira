import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Reserve {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  current_amount: number;
  target_amount: number | null;
  created_at: string;
  updated_at: string;
}

export interface ReserveRule {
  id: string;
  user_id: string;
  reserve_id: string;
  name: string;
  rule_type: 'percentage' | 'fixed' | 'conditional';
  percentage: number | null;
  fixed_amount: number | null;
  condition_type: 'greater_than' | 'less_than' | 'always' | null;
  condition_value: number | null;
  priority: number;
  created_at: string;
}

export interface ReserveTransaction {
  id: string;
  user_id: string;
  reserve_id: string;
  transaction_id: string | null;
  type: 'deposit' | 'withdrawal';
  amount: number;
  description: string | null;
  date: string;
  created_at: string;
}

export interface DistributionResult {
  reserve_id: string;
  reserve_name: string;
  amount: number;
  rule_name: string;
}

export function useReserves() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const reservesQuery = useQuery({
    queryKey: ['reserves', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reserves')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data as Reserve[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const rulesQuery = useQuery({
    queryKey: ['reserve_rules', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reserve_rules')
        .select('*')
        .order('priority', { ascending: true });
      if (error) throw error;
      return data as ReserveRule[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const reserveTxQuery = useQuery({
    queryKey: ['reserve_transactions', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reserve_transactions')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data as ReserveTransaction[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const addReserve = useMutation({
    mutationFn: async (reserve: Omit<Reserve, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'current_amount'>) => {
      const { data, error } = await supabase
        .from('reserves')
        .insert({ ...reserve, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reserves'] }),
  });

  const updateReserve = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Reserve> & { id: string }) => {
      const { data, error } = await supabase
        .from('reserves')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reserves'] }),
  });

  const deleteReserve = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('reserves').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserves'] });
      queryClient.invalidateQueries({ queryKey: ['reserve_rules'] });
      queryClient.invalidateQueries({ queryKey: ['reserve_transactions'] });
    },
  });

  const addRule = useMutation({
    mutationFn: async (rule: Omit<ReserveRule, 'id' | 'user_id' | 'created_at'>) => {
      const { data, error } = await supabase
        .from('reserve_rules')
        .insert({ ...rule, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reserve_rules'] }),
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('reserve_rules').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reserve_rules'] }),
  });

  const depositToReserve = useMutation({
    mutationFn: async ({ reserveId, amount, description, transactionId }: { reserveId: string; amount: number; description?: string; transactionId?: string }) => {
      const { error: txError } = await supabase
        .from('reserve_transactions')
        .insert({ reserve_id: reserveId, user_id: user!.id, type: 'deposit', amount, description: description || null, transaction_id: transactionId || null });
      if (txError) throw txError;

      const reserve = reservesQuery.data?.find(r => r.id === reserveId);
      if (reserve) {
        const { error: updError } = await supabase
          .from('reserves')
          .update({ current_amount: reserve.current_amount + amount })
          .eq('id', reserveId);
        if (updError) throw updError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserves'] });
      queryClient.invalidateQueries({ queryKey: ['reserve_transactions'] });
    },
  });

  const withdrawFromReserve = useMutation({
    mutationFn: async ({ reserveId, amount, description }: { reserveId: string; amount: number; description?: string }) => {
      const { error: txError } = await supabase
        .from('reserve_transactions')
        .insert({ reserve_id: reserveId, user_id: user!.id, type: 'withdrawal', amount, description: description || null });
      if (txError) throw txError;

      const reserve = reservesQuery.data?.find(r => r.id === reserveId);
      if (reserve) {
        const newAmount = Math.max(0, reserve.current_amount - amount);
        const { error: updError } = await supabase
          .from('reserves')
          .update({ current_amount: newAmount })
          .eq('id', reserveId);
        if (updError) throw updError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reserves'] });
      queryClient.invalidateQueries({ queryKey: ['reserve_transactions'] });
    },
  });

  /** Calcula quanto vai para cada reserva dado um valor de receita */
  const applyRulesToIncome = (incomeAmount: number): DistributionResult[] => {
    const rules = rulesQuery.data ?? [];
    const reserves = reservesQuery.data ?? [];
    const results: DistributionResult[] = [];

    for (const rule of rules) {
      const reserve = reserves.find(r => r.id === rule.reserve_id);
      if (!reserve) continue;

      let amount = 0;

      if (rule.rule_type === 'percentage' && rule.percentage) {
        amount = (incomeAmount * rule.percentage) / 100;
      } else if (rule.rule_type === 'fixed' && rule.fixed_amount) {
        amount = rule.fixed_amount;
      } else if (rule.rule_type === 'conditional') {
        const conditionMet =
          (rule.condition_type === 'greater_than' && incomeAmount > (rule.condition_value ?? 0)) ||
          (rule.condition_type === 'less_than' && incomeAmount < (rule.condition_value ?? 0)) ||
          rule.condition_type === 'always';

        if (conditionMet) {
          if (rule.percentage) amount = (incomeAmount * rule.percentage) / 100;
          else if (rule.fixed_amount) amount = rule.fixed_amount;
        }
      }

      if (amount > 0) {
        results.push({
          reserve_id: reserve.id,
          reserve_name: reserve.name,
          amount: Math.round(amount * 100) / 100,
          rule_name: rule.name,
        });
      }
    }

    return results;
  };

  return {
    reserves: reservesQuery.data ?? [],
    rules: rulesQuery.data ?? [],
    reserveTransactions: reserveTxQuery.data ?? [],
    isLoading: reservesQuery.isLoading,
    isError: reservesQuery.isError,
    refetch: reservesQuery.refetch,
    addReserve,
    updateReserve,
    deleteReserve,
    addRule,
    deleteRule,
    depositToReserve,
    withdrawFromReserve,
    applyRulesToIncome,
  };
}

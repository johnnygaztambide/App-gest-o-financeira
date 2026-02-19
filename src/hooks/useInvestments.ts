import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Investment {
  id: string;
  user_id: string;
  name: string;
  type: 'fixed_income' | 'variable' | 'crypto' | 'real_estate' | 'other';
  invested_amount: number;
  current_amount: number;
  monthly_rate: number;
  purchase_date: string;
  maturity_date: string | null;
  notes: string | null;
  color: string;
  icon: string;
  created_at: string;
  updated_at: string;
}

export const INVESTMENT_TYPES: Record<Investment['type'], string> = {
  fixed_income: 'Renda Fixa',
  variable: 'Renda Variável',
  crypto: 'Cripto',
  real_estate: 'FII / Imóveis',
  other: 'Outro',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export function useInvestments() {
  const { session } = useAuth();
  const qc = useQueryClient();
  const userId = session?.user?.id;

  const { data: investments = [], isLoading } = useQuery({
    queryKey: ['investments', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await db.from('investments').select('*').eq('user_id', userId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data as Investment[];
    },
  });

  const addInvestment = useMutation({
    mutationFn: async (payload: Omit<Investment, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await db.from('investments').insert({ ...payload, user_id: userId! }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investments'] }),
  });

  const updateInvestment = useMutation({
    mutationFn: async ({ id, ...payload }: Partial<Investment> & { id: string }) => {
      const { data, error } = await db.from('investments').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investments'] }),
  });

  const deleteInvestment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from('investments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['investments'] }),
  });

  const totalInvested = investments.reduce((s, i) => s + Number(i.invested_amount), 0);
  const totalCurrent = investments.reduce((s, i) => s + Number(i.current_amount), 0);
  const totalProfit = totalCurrent - totalInvested;

  return { investments, isLoading, addInvestment, updateInvestment, deleteInvestment, totalInvested, totalCurrent, totalProfit };
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface SharedReport {
  id: string;
  user_id: string;
  token: string;
  month: number;
  year: number;
  show_amounts: boolean;
  show_categories: boolean;
  expires_at: string;
  created_at: string;
}

export function useSharedReports() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['shared_reports', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shared_reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as SharedReport[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const createReport = useMutation({
    mutationFn: async (report: Omit<SharedReport, 'id' | 'user_id' | 'token' | 'created_at' | 'expires_at'>) => {
      const { data, error } = await supabase
        .from('shared_reports')
        .insert({ ...report, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data as SharedReport;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shared_reports'] }),
  });

  const deleteReport = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('shared_reports').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['shared_reports'] }),
  });

  return {
    reports: query.data ?? [],
    isLoading: query.isLoading,
    createReport,
    deleteReport,
  };
}

/** Busca um relatório público por token (sem auth) */
export async function fetchSharedReport(token: string) {
  const { data: report, error } = await supabase
    .from('shared_reports')
    .select('*')
    .eq('token', token)
    .single();
  if (error || !report) return null;

  // Busca transações do usuário para o mês/ano do relatório
  const start = `${report.year}-${String(report.month).padStart(2, '0')}-01`;
  const end = new Date(report.year, report.month, 0).toISOString().split('T')[0];

  const { data: transactions } = await supabase
    .from('transactions')
    .select('*, category:categories(*)')
    .eq('user_id', report.user_id)
    .gte('date', start)
    .lte('date', end);

  return { report: report as SharedReport, transactions: transactions ?? [] };
}

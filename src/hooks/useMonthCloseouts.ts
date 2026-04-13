import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface MonthCloseout {
  id: string;
  user_id: string;
  month: number;
  year: number;
  score: number;
  pending_count: number;
  paid_count: number;
  notes: string | null;
  created_at: string;
}

export function useMonthCloseouts() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['month_closeouts', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('month_closeouts')
        .select('*')
        .eq('user_id', user!.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false });
      if (error) throw error;
      return data as MonthCloseout[];
    },
    enabled: !!user,
  });

  const addCloseout = useMutation({
    mutationFn: async (closeout: { month: number; year: number; score: number; pending_count?: number; paid_count?: number; notes?: string | null }) => {
      const { data, error } = await supabase
        .from('month_closeouts')
        .upsert({
          user_id: user!.id,
          month: closeout.month,
          year: closeout.year,
          score: closeout.score,
          pending_count: closeout.pending_count ?? 0,
          paid_count: closeout.paid_count ?? 0,
          notes: closeout.notes ?? null,
        }, { onConflict: 'user_id,month,year' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['month_closeouts'] }),
  });

  // Migrar dados do localStorage para o banco (executar uma vez)
  const migrateFromLocalStorage = async () => {
    try {
      const raw = localStorage.getItem('closeout_history');
      if (!raw) return;
      const localData = JSON.parse(raw) as Array<{ month: number; year: number; score: number; closedAt: string }>;
      if (!localData.length) return;

      for (const record of localData) {
        const createdDate = new Date(record.closedAt);
        await supabase.from('month_closeouts').upsert({
          user_id: user!.id,
          month: record.month,
          year: record.year,
          score: record.score,
          created_at: createdDate.toISOString(),
        }, { onConflict: 'user_id,month,year' });
      }

      // Limpar localStorage após migração
      localStorage.removeItem('closeout_history');
    } catch (e) {
      console.error('Erro ao migrar closeout do localStorage:', e);
    }
  };

  return {
    closeouts: query.data ?? [],
    isLoading: query.isLoading,
    addCloseout,
    migrateFromLocalStorage,
  };
}

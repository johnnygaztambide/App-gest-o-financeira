import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Watchlist {
  id: string;
  user_id: string;
  category_id: string;
  target: number;
  created_at: string;
}

export function useWatchlists() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['watchlists', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('watchlists')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Watchlist[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,     // 2 minutos
    gcTime: 5 * 60 * 1000,         // 5 minutos
  });

  const addWatchlist = useMutation({
    mutationFn: async ({ categoryId, target }: { categoryId: string; target: number }) => {
      const { data, error } = await supabase
        .from('watchlists')
        .insert({ user_id: user!.id, category_id: categoryId, target })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['watchlists'] }),
  });

  const deleteWatchlist = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('watchlists').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['watchlists'] }),
  });

  return {
    watchlists: query.data ?? [],
    isLoading: query.isLoading,
    addWatchlist,
    deleteWatchlist,
  };
}

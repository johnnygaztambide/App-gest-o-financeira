import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tables, TablesInsert } from '@/integrations/supabase/types';

export type Category = Tables<'categories'>;
export type CategoryInsert = TablesInsert<'categories'>;

export function useCategories() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['categories', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return data as Category[];
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,     // 5 minutos
    gcTime: 10 * 60 * 1000,        // 10 minutos
  });

  const addCategory = useMutation({
    mutationFn: async (cat: Omit<CategoryInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from('categories')
        .insert({ ...cat, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });

  const seedDefaultCategories = useMutation({
    mutationFn: async () => {
      const defaults = [
        { name: 'Alimentação', icon: '🍔', type: 'expense', color: '#f97316' },
        { name: 'Transporte', icon: '🚗', type: 'expense', color: '#3b82f6' },
        { name: 'Moradia', icon: '🏠', type: 'expense', color: '#00FF7F' },
        { name: 'Saúde', icon: '💊', type: 'expense', color: '#ef4444' },
        { name: 'Educação', icon: '📚', type: 'expense', color: '#06b6d4' },
        { name: 'Lazer', icon: '🎮', type: 'expense', color: '#ec4899' },
        { name: 'Compras', icon: '🛍️', type: 'expense', color: '#f59e0b' },
        { name: 'Assinaturas', icon: '📱', type: 'expense', color: '#6366f1' },
        { name: 'Salário', icon: '💰', type: 'income', color: '#10b981' },
        { name: 'Freelance', icon: '💻', type: 'income', color: '#14b8a6' },
        { name: 'Investimentos', icon: '📈', type: 'income', color: '#22c55e' },
        { name: 'Outros', icon: '📦', type: 'expense', color: '#94a3b8' },
      ];
      const { error } = await supabase
        .from('categories')
        .insert(defaults.map((c, i) => ({ ...c, user_id: user!.id, sort_order: i })));
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });

  return {
    categories: query.data ?? [],
    isLoading: query.isLoading,
    addCategory,
    seedDefaultCategories,
  };
}

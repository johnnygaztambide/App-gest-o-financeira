import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type Category = Tables<'categories'>;
export type CategoryInsert = TablesInsert<'categories'>;
export type CategoryUpdate = TablesUpdate<'categories'>;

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
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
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

  const updateCategory = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Omit<CategoryUpdate, 'user_id' | 'id'>) => {
      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });

  const seedDefaultCategories = useMutation({
    mutationFn: async () => {
      const defaults = [
        { name: 'Comida', icon: 'UtensilsCrossed', type: 'expense', color: '#7c3aed' },
        { name: 'Transporte', icon: 'Bus', type: 'expense', color: '#0891b2' },
        { name: 'Entretenimento', icon: 'Clapperboard', type: 'expense', color: '#2563eb' },
        { name: 'Pets', icon: 'PawPrint', type: 'expense', color: '#16a34a' },
        { name: 'Saúde', icon: 'HeartPulse', type: 'expense', color: '#059669' },
        { name: 'Família', icon: 'Users', type: 'expense', color: '#dc2626' },
        { name: 'Roupa', icon: 'Shirt', type: 'expense', color: '#d97706' },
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
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
    addCategory,
    updateCategory,
    deleteCategory,
    seedDefaultCategories,
  };
}

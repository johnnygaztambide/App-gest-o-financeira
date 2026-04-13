import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface JournalEntry {
  id: string;
  user_id: string;
  title: string;
  content: string;
  mood: 'bad' | 'neutral' | 'good';
  tags: string[];
  linked_transaction_id: string | null;
  linked_category_id: string | null;
  date: string;
  created_at: string;
  updated_at: string;
}

export function useJournal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['financial_journal', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('financial_journal')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return data as JournalEntry[];
    },
    enabled: !!user,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const addEntry = useMutation({
    mutationFn: async (entry: Omit<JournalEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('financial_journal')
        .insert({ ...entry, user_id: user!.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['financial_journal'] }),
  });

  const updateEntry = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<JournalEntry> & { id: string }) => {
      const { data, error } = await supabase
        .from('financial_journal')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['financial_journal'] }),
  });

  const deleteEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('financial_journal').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['financial_journal'] }),
  });

  return {
    entries: query.data ?? [],
    isLoading: query.isLoading,
    addEntry,
    updateEntry,
    deleteEntry,
  };
}

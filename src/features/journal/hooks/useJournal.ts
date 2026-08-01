import { useCrud } from '@/shared/hooks/useCrud';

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
  const crud = useCrud<JournalEntry, JournalEntry, Partial<JournalEntry>>({
    table: 'financial_journal',
    queryKey: 'financial_journal',
    order: { column: 'date', ascending: false },
  });

  return {
    entries: crud.data,
    isLoading: crud.isLoading,
    addEntry: crud.add,
    updateEntry: crud.update,
    deleteEntry: crud.remove,
  };
}
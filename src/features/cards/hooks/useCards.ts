import { useCrud } from '@/shared/hooks/useCrud';
import { Tables, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';

export type CreditCard = Tables<'credit_cards'>;
export type CreditCardInsert = TablesInsert<'credit_cards'>;
export type CreditCardUpdate = TablesUpdate<'credit_cards'>;

export function useCards() {
  const crud = useCrud<CreditCard, CreditCardInsert, CreditCardUpdate>({
    table: 'credit_cards',
    queryKey: 'credit_cards',
    order: { column: 'created_at', ascending: true },
  });

  return {
    cards: crud.data,
    isLoading: crud.isLoading,
    isError: crud.isError,
    refetch: crud.refetch,
    addCard: crud.add,
    updateCard: crud.update,
    deleteCard: crud.remove,
  };
}
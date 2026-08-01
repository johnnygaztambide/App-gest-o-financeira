import { useCrud } from '@/shared/hooks/useCrud';

export interface Debt {
  id: string;
  user_id: string;
  name: string;
  balance: number;
  monthly_rate: number;
  minimum_payment: number;
  creditor: string | null;
  category: string | null;
  color: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function useDebts() {
  const crud = useCrud<Debt, Debt, Partial<Debt>>({
    table: 'debts',
    queryKey: 'debts',
    order: { column: 'balance', ascending: false },
  });

  return {
    debts: crud.data,
    isLoading: crud.isLoading,
    addDebt: crud.add,
    updateDebt: crud.update,
    deleteDebt: crud.remove,
  };
}
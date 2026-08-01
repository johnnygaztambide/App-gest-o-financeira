import { useCrud } from '@/shared/hooks/useCrud';

export type VaultCategory = 'bank_account' | 'card' | 'pix' | 'password' | 'other';

export interface VaultItem {
  id: string;
  user_id: string;
  title: string;
  category: VaultCategory;
  fields: Record<string, string>;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function useVault() {
  const crud = useCrud<VaultItem, VaultItem, Partial<VaultItem>>({
    table: 'vault_items',
    queryKey: 'vault_items',
    order: { column: 'created_at', ascending: false },
  });

  return {
    items: crud.data,
    isLoading: crud.isLoading,
    addItem: crud.add,
    updateItem: crud.update,
    deleteItem: crud.remove,
  };
}
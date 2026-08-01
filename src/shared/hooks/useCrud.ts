import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface CrudConfig {
  /** Nome da tabela no Supabase */
  table: string;
  /** Chave base para o React Query (ex: 'goals') */
  queryKey: string;
  /** Coluna e direção para ordenação */
  order?: { column: string; ascending?: boolean };
  /** Customização do staleTime */
  staleTime?: number;
  /** Customização do gcTime (garbage collection) */
  gcTime?: number;
}

interface CrudResult<TData, TInsert, TUpdate> {
  data: TData[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => Promise<any>;
  add: (item: Omit<TInsert, 'user_id'>) => Promise<TData>;
  update: (item: TUpdate & { id: string }) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

/**
 * Factory de hooks CRUD padronizado para tabelas do Supabase.
 *
 * Elimina ~400 linhas de código duplicado entre useGoals, useAccounts,
 * useCards, useBudgets, useInvestments, useJournal, useDebts, etc.
 *
 * Cada feature ainda pode estender o hook com mutações customizadas
 * (ex: toggleFavorite, contribute) usando o resultado base.
 *
 * @example
 *   const { data, isLoading, isError, error, refetch, add, update, remove } =
 *     useCrud<Goal, GoalInsert, GoalUpdate>({ table: 'goals', queryKey: 'goals' });
 */
export function useCrud<TData, TInsert, TUpdate>(
  config: CrudConfig
): CrudResult<TData, TInsert, TUpdate> {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { table, queryKey, order, staleTime = 2 * 60 * 1000, gcTime = 5 * 60 * 1000 } = config;

  const query = useQuery({
    queryKey: [queryKey, user?.id],
    queryFn: async () => {
      let q = supabase.from(table).select('*');
      if (order) q = q.order(order.column, { ascending: order.ascending ?? false });
      const { data, error } = await q;
      if (error) throw error;
      return data as TData[];
    },
    enabled: !!user,
    staleTime,
    gcTime,
  });

  const add = useMutation({
    mutationFn: async (item: Omit<TInsert, 'user_id'>) => {
      const { data, error } = await supabase
        .from(table)
        .insert({ ...item, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data as TData;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKey] }),
  });

  const update = useMutation({
    mutationFn: async ({ id, ...updates }: TUpdate & { id: string }) => {
      const { error } = await supabase.from(table).update(updates as any).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKey] }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [queryKey] }),
  });

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: query.refetch,
    add: add.mutateAsync as any,
    update: update.mutateAsync as any,
    remove: remove.mutateAsync as any,
  };
}
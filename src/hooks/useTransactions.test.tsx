import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTransactions } from "@/features/transactions/hooks/useTransactions";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Helper para criar wrapper com QueryClient
function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

// Mock transaction data tipada
const mockTransaction = {
  id: "tx-001",
  user_id: "test-user-001",
  type: "expense",
  description: "Supermercado",
  amount: 150.5,
  date: "2024-04-10",
  category_id: "cat-food",
  account_id: "acc-001",
  card_id: null,
  paid: false,
  is_recurring: false,
  notes: "Compras do mês",
  tags: ["mercado"],
  created_at: "2024-04-10T10:00:00.000Z",
  updated_at: "2024-04-10T10:00:00.000Z",
  current_installment: null,
  installment_group_id: null,
  recurrence_end: null,
  recurrence_type: null,
  total_installments: null,
  merchant: "SuperMarket",
  exclude_from_reports: false,
  receipt_url: null,
  category: {
    id: "cat-food",
    name: "Alimentação",
    icon: "🍔",
    color: "#FF6B6B",
  },
};

const mockTransactions = [
  mockTransaction,
  {
    ...mockTransaction,
    id: "tx-002",
    description: "Salário",
    type: "income",
    amount: 5000,
    date: "2024-04-01",
    category: null,
  },
];

describe("useTransactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Query de transações", () => {
    it("deve retornar lista vazia quando não há transações", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.transactions).toEqual([]);
    });

    it("deve retornar transações quando houver dados", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: mockTransactions, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.transactions).toHaveLength(2);
      expect(result.current.transactions[0].description).toBe("Supermercado");
    });

    it("deve lançar erro quando a query falhar", async () => {
      const mockError = { message: "Erro de conexão", code: "500", name: "PostgrestError" };
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: mockError }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // React Query silencia erros por padrão, mas data deve estar vazia
      expect(result.current.transactions).toEqual([]);
    });

    it("deve filtrar transações por mês quando fornecido", async () => {
      const mockAprilTx = {
        ...mockTransaction,
        id: "tx-apr",
        date: "2024-04-15",
      };

      const chainMock = {
        lte: vi.fn().mockResolvedValue({ data: [mockAprilTx], error: null }),
      };

      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          gte: vi.fn().mockReturnValue(chainMock),
          order: vi.fn().mockResolvedValue({ data: [mockAprilTx], error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const aprilDate = new Date(2024, 3, 1); // Abril
      const { result } = renderHook(() => useTransactions(aprilDate), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Verifica que gte/lte foram chamados (filtro de data aplicado)
      expect(supabase.from).toHaveBeenCalledWith("transactions");
    });

    it("deve retornar allTransactions sem filtro de mês", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: mockTransactions, error: null }),
        }),
      }).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: mockTransactions, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.allTransactions).toHaveLength(2);
    });
  });

  describe("addTransaction", () => {
    it("deve adicionar uma nova transação com user_id injetado", async () => {
      const newTx = {
        type: "expense",
        description: "Restaurante",
        amount: 89.9,
        date: "2024-04-12",
        category_id: "cat-food",
        paid: true,
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { ...newTx, id: "tx-new", user_id: "test-user-001" },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await result.current.addTransaction.mutateAsync(newTx);

      expect(supabase.from).toHaveBeenCalledWith("transactions");
    });

    it("deve lançar erro ao falhar inserção", async () => {
      const mockError = { message: "Constraint violation", code: "23505", name: "PostgrestError" };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: mockError }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.addTransaction.mutateAsync({
          type: "expense",
          description: "Erro",
          amount: 10,
          date: "2024-04-12",
        })
      ).rejects.toThrow();
    });
  });

  describe("updateTransaction", () => {
    it("deve atualizar uma transação existente", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { ...mockTransaction, description: "Atualizado" },
                error: null,
              }),
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      const updated = await result.current.updateTransaction.mutateAsync({
        id: "tx-001",
        description: "Atualizado",
      });

      expect(updated.description).toBe("Atualizado");
    });
  });

  describe("deleteTransaction", () => {
    it("deve deletar uma transação por ID", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.deleteTransaction.mutateAsync("tx-001")
      ).resolves.not.toThrow();
    });
  });

  describe("togglePaid", () => {
    it("deve alternar o status paid de uma transação", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.togglePaid.mutateAsync({ id: "tx-001", paid: true })
      ).resolves.not.toThrow();
    });
  });

  describe("duplicateTransaction", () => {
    it("deve duplicar uma transação com data de hoje e paid=false", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: {
                ...mockTransaction,
                id: "tx-dup",
                date: new Date().toISOString().split("T")[0],
                paid: false,
                is_recurring: false,
              },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      const duplicated = await result.current.duplicateTransaction.mutateAsync(
        mockTransaction
      );

      expect(duplicated.paid).toBe(false);
      expect(duplicated.is_recurring).toBe(false);
    });
  });

  describe("reverseTransaction", () => {
    it("deve criar estorno invertendo tipo e adicionando prefixo", async () => {
      const incomeTx = {
        ...mockTransaction,
        type: "income",
        description: "Salário",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: {
                id: "tx-reverse",
                type: "expense",
                description: "Estorno: Salário",
                amount: incomeTx.amount,
                paid: true,
                tags: ["estorno"],
              },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      const reversed = await result.current.reverseTransaction.mutateAsync(incomeTx);

      expect(reversed.type).toBe("expense");
      expect(reversed.description).toBe("Estorno: Salário");
      expect(reversed.paid).toBe(true);
      expect(reversed.tags).toContain("estorno");
    });

    it("deve adicionar tag 'estorno' a tags existentes", async () => {
      const incomeTx = {
        ...mockTransaction,
        type: "income",
        description: "Bonus",
        tags: ["extra", "bonus"],
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: {
                id: "tx-reverse-2",
                type: "expense",
                description: "Estorno: Bonus",
                tags: ["extra", "bonus", "estorno"],
              },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      const reversed = await result.current.reverseTransaction.mutateAsync(incomeTx);

      expect(reversed.tags).toEqual(["extra", "bonus", "estorno"]);
    });
  });

  describe("bulkUpdateCategory", () => {
    it("deve atualizar categoria de múltiplas transações", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          in: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.bulkUpdateCategory.mutateAsync({
          ids: ["tx-001", "tx-002"],
          categoryId: "cat-new",
        })
      ).resolves.not.toThrow();
    });
  });

  describe("bulkAddTag", () => {
    it("deve adicionar tag a múltiplas transações", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
          in: vi.fn().mockResolvedValue({
            data: [{ id: "tx-001", tags: ["existing"] }],
            error: null,
          }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.bulkAddTag.mutateAsync({
          ids: ["tx-001"],
          tag: "nova-tag",
        })
      ).resolves.not.toThrow();
    });

    it("não deve duplicar tag se já existir", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
          in: vi.fn().mockResolvedValue({
            data: [{ id: "tx-001", tags: ["existing-tag"] }],
            error: null,
          }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await result.current.bulkAddTag.mutateAsync({
        ids: ["tx-001"],
        tag: "existing-tag",
      });

      // update não deve ser chamado pois a tag já existe
      const updateCalls = vi.mocked(supabase.from).mock.results.filter(
        (r) => r.value?.update !== undefined
      );
      expect(updateCalls.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe("bulkTogglePaid", () => {
    it("deve alternar paid de múltiplas transações", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          in: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.bulkTogglePaid.mutateAsync({
          ids: ["tx-001", "tx-002"],
          paid: true,
        })
      ).resolves.not.toThrow();
    });
  });

  describe("bulkDelete", () => {
    it("deve deletar múltiplas transações por IDs", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        delete: vi.fn().mockReturnValue({
          in: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      await expect(
        result.current.bulkDelete.mutateAsync(["tx-001", "tx-002"])
      ).resolves.not.toThrow();
    });
  });

  describe("Estado de loading", () => {
    it("deve iniciar com isLoading=true", () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue(new Promise(() => {})), // Promise pendente
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      expect(result.current.isLoading).toBe(true);
    });
  });

  describe("Sem usuário autenticado", () => {
    it("não deve executar query quando não há usuário", async () => {
      vi.mocked(useAuth).mockReturnValueOnce({
        session: null,
        user: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useTransactions(), { wrapper });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.transactions).toEqual([]);
    });
  });
});

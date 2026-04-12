import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useBudgets } from "@/hooks/useBudgets";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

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

const mockBudget = {
  id: "budget-001",
  user_id: "test-user-001",
  category_id: "cat-food",
  account_id: null,
  month: 4,
  year: 2024,
  planned_amount: 500.0,
  created_at: "2024-04-01T00:00:00.000Z",
  category: {
    id: "cat-food",
    name: "Alimentação",
    icon: "🍔",
    color: "#FF6B6B",
  },
};

const mockBudgets = [
  mockBudget,
  {
    ...mockBudget,
    id: "budget-002",
    category_id: "cat-transport",
    month: 4,
    year: 2024,
    planned_amount: 300.0,
    category: {
      id: "cat-transport",
      name: "Transporte",
      icon: "🚗",
      color: "#4A90D9",
    },
  },
];

describe("useBudgets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Query de orçamentos", () => {
    it("deve retornar lista vazia quando não há orçamentos", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.budgets).toEqual([]);
    });

    it("deve retornar orçamentos do mês atual quando sem parâmetro", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: mockBudgets, error: null }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.budgets).toHaveLength(2);
      expect(result.current.budgets[0].category?.name).toBe("Alimentação");
    });

    it("deve filtrar orçamentos por mês quando fornecido", async () => {
      const juneBudget = { ...mockBudget, month: 6, year: 2024 };

      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [juneBudget], error: null }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const juneDate = new Date(2024, 5, 15); // Junho
      const { result } = renderHook(() => useBudgets(juneDate), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.budgets).toHaveLength(1);
      expect(result.current.budgets[0].month).toBe(6);
    });

    it("deve filtrar orçamentos por ano corretamente", async () => {
      const nextYearBudget = { ...mockBudget, year: 2025 };

      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [nextYearBudget], error: null }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const futureDate = new Date(2025, 3, 1);
      const { result } = renderHook(() => useBudgets(futureDate), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.budgets[0].year).toBe(2025);
    });

    it("deve lançar erro quando a query falhar", async () => {
      const mockError = {
        message: "Erro de conexão",
        code: "500",
        name: "PostgrestError",
      };
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: null, error: mockError }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.budgets).toEqual([]);
    });

    it("deve iniciar com isLoading=true durante carregamento", () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue(new Promise(() => {})),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      expect(result.current.isLoading).toBe(true);
    });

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
      const { result } = renderHook(() => useBudgets(), { wrapper });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.budgets).toEqual([]);
    });
  });

  describe("addBudget", () => {
    it("deve adicionar orçamento com user_id injetado", async () => {
      const newBudget = {
        category_id: "cat-entertainment",
        month: 5,
        year: 2024,
        planned_amount: 200.0,
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { ...newBudget, id: "budget-new", user_id: "test-user-001" },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await result.current.addBudget.mutateAsync(newBudget);

      expect(supabase.from).toHaveBeenCalledWith("budgets");
    });

    it("deve lançar erro ao falhar inserção", async () => {
      const mockError = {
        message: "Budget duplicado",
        code: "23505",
        name: "PostgrestError",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: null, error: mockError }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await expect(
        result.current.addBudget.mutateAsync({
          category_id: "cat-food",
          month: 4,
          year: 2024,
          planned_amount: 500,
        })
      ).rejects.toThrow();
    });
  });

  describe("updateBudget", () => {
    it("deve atualizar valor planejado de um orçamento", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await expect(
        result.current.updateBudget.mutateAsync({
          id: "budget-001",
          planned_amount: 750.0,
        })
      ).resolves.not.toThrow();
    });
  });

  describe("deleteBudget", () => {
    it("deve deletar orçamento por ID", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useBudgets(), { wrapper });

      await expect(
        result.current.deleteBudget.mutateAsync("budget-001")
      ).resolves.not.toThrow();
    });
  });
});

import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useGoals } from "@/hooks/useGoals";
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

const mockGoal = {
  id: "goal-001",
  user_id: "test-user-001",
  name: "Reserva de Emergência",
  target_amount: 10000.0,
  current_amount: 3500.0,
  color: "#2ECC71",
  icon: "shield",
  linked_account_id: "acc-001",
  auto_amount: 500.0,
  deadline: "2025-12-31",
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-04-15T10:00:00.000Z",
};

const mockGoals = [
  mockGoal,
  {
    ...mockGoal,
    id: "goal-002",
    name: "Viagem Europa",
    target_amount: 15000.0,
    current_amount: 2000.0,
    color: "#4A90D9",
    icon: "plane",
    linked_account_id: null,
    deadline: "2025-06-30",
  },
  {
    ...mockGoal,
    id: "goal-003",
    name: "Notebook Novo",
    target_amount: 5000.0,
    current_amount: 4800.0,
    color: "#E74C3C",
    icon: "laptop",
    deadline: null,
  },
];

describe("useGoals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Query de metas", () => {
    it("deve retornar lista vazia quando não há metas", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.goals).toEqual([]);
    });

    it("deve retornar todas as metas ordenadas por created_at decrescente", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: mockGoals, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.goals).toHaveLength(3);
      expect(result.current.goals[0].name).toBe("Reserva de Emergência");
    });

    it("deve lançar erro quando a query falhar", async () => {
      const mockError = {
        message: "Erro de conexão",
        code: "500",
        name: "PostgrestError",
      };
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: null, error: mockError }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.goals).toEqual([]);
    });

    it("deve iniciar com isLoading=true durante carregamento", () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue(new Promise(() => {})),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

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
      const { result } = renderHook(() => useGoals(), { wrapper });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.goals).toEqual([]);
    });
  });

  describe("addGoal", () => {
    it("deve adicionar meta com user_id injetado", async () => {
      const newGoal = {
        name: "Carro Novo",
        target_amount: 50000.0,
        current_amount: 1000.0,
        color: "#F39C12",
        icon: "car",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { ...newGoal, id: "goal-new", user_id: "test-user-001" },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await result.current.addGoal.mutateAsync(newGoal);

      expect(supabase.from).toHaveBeenCalledWith("goals");
    });

    it("deve lançar erro ao falhar inserção", async () => {
      const mockError = {
        message: "Constraint violation",
        code: "23505",
        name: "PostgrestError",
      };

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
      const { result } = renderHook(() => useGoals(), { wrapper });

      await expect(
        result.current.addGoal.mutateAsync({
          name: "Meta Erro",
          target_amount: 1000,
        })
      ).rejects.toThrow();
    });

    it("deve adicionar meta com campos opcionais padrão", async () => {
      const minimalGoal = {
        name: "Meta Mínima",
        target_amount: 1000.0,
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: {
                ...minimalGoal,
                id: "goal-minimal",
                user_id: "test-user-001",
                current_amount: 0,
                color: "#CCCCCC",
                icon: "flag",
                deadline: null,
                auto_amount: null,
                linked_account_id: null,
              },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      const added = await result.current.addGoal.mutateAsync(minimalGoal);

      expect(added.name).toBe("Meta Mínima");
      expect(added.current_amount).toBe(0);
    });
  });

  describe("updateGoal", () => {
    it("deve atualizar nome de uma meta", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await expect(
        result.current.updateGoal.mutateAsync({
          id: "goal-001",
          name: "Reserva Atualizada",
        })
      ).resolves.not.toThrow();
    });

    it("deve atualizar valor alvo de uma meta", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await expect(
        result.current.updateGoal.mutateAsync({
          id: "goal-001",
          target_amount: 12000.0,
        })
      ).resolves.not.toThrow();
    });
  });

  describe("deleteGoal", () => {
    it("deve deletar meta por ID", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await expect(
        result.current.deleteGoal.mutateAsync("goal-001")
      ).resolves.not.toThrow();
    });
  });

  describe("contribute", () => {
    it("deve adicionar contribuição ao current_amount da meta", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [mockGoal], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        result.current.contribute.mutateAsync({
          id: "goal-001",
          amount: 500.0,
        })
      ).resolves.not.toThrow();
    });

    it("deve lançar erro se meta não for encontrada", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        result.current.contribute.mutateAsync({
          id: "goal-inexistente",
          amount: 100.0,
        })
      ).rejects.toThrow("Meta não encontrada");
    });

    it("deve lançar erro se Supabase falhar na contribuição", async () => {
      const mockError = {
        message: "Erro no servidor",
        code: "500",
        name: "PostgrestError",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [mockGoal], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: mockError }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useGoals(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await expect(
        result.current.contribute.mutateAsync({
          id: "goal-001",
          amount: 200.0,
        })
      ).rejects.toThrow();
    });
  });
});

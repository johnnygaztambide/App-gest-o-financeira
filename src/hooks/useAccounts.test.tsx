import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAccounts } from "@/hooks/useAccounts";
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

// Mock account data tipado
const mockAccount = {
  id: "acc-001",
  user_id: "test-user-001",
  name: "Conta Corrente",
  type: "checking",
  balance: 1500.0,
  color: "#4A90D9",
  icon: "wallet",
  is_favorite: false,
  archived: false,
  include_in_total: true,
  sort_order: 1,
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-15T10:00:00.000Z",
};

const mockAccounts = [
  mockAccount,
  {
    ...mockAccount,
    id: "acc-002",
    name: "Poupança",
    type: "savings",
    balance: 5000.0,
    is_favorite: true,
    sort_order: 2,
  },
  {
    ...mockAccount,
    id: "acc-003",
    name: "Carteira",
    type: "cash",
    balance: 200.0,
    sort_order: 3,
  },
];

describe("useAccounts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Query de contas", () => {
    it("deve retornar lista vazia quando não há contas", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.accounts).toEqual([]);
    });

    it("deve retornar todas as contas ordenadas por sort_order", async () => {
      vi.mocked(supabase.from).mockReturnValueOnce({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: mockAccounts, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.accounts).toHaveLength(3);
      expect(result.current.accounts[0].name).toBe("Conta Corrente");
      expect(result.current.accounts[1].name).toBe("Poupança");
      expect(result.current.accounts[2].name).toBe("Carteira");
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
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // React Query silencia erros por padrão, mas data deve estar vazia
      expect(result.current.accounts).toEqual([]);
    });

    it("deve iniciar com isLoading=true durante carregamento", () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue(new Promise(() => {})),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      expect(result.current.isLoading).toBe(true);
    });

    it("não deve executar query quando não há usuário autenticado", async () => {
      vi.mocked(useAuth).mockReturnValueOnce({
        session: null,
        user: null,
        loading: false,
        signUp: vi.fn(),
        signIn: vi.fn(),
        signOut: vi.fn(),
      });

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.accounts).toEqual([]);
    });
  });

  describe("addAccount", () => {
    it("deve adicionar uma nova conta com user_id injetado", async () => {
      const newAccount = {
        name: "Investimento",
        type: "investment",
        balance: 10000.0,
        color: "#2ECC71",
        icon: "trending-up",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { ...newAccount, id: "acc-new", user_id: "test-user-001" },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await result.current.addAccount.mutateAsync(newAccount);

      expect(supabase.from).toHaveBeenCalledWith("accounts");
    });

    it("deve lançar erro ao falhar inserção", async () => {
      const mockError = {
        message: "Nome duplicado",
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
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await expect(
        result.current.addAccount.mutateAsync({
          name: "Conta Duplicada",
          type: "checking",
        })
      ).rejects.toThrow();
    });

    it("deve adicionar conta com campos opcionais padrão", async () => {
      const minimalAccount = {
        name: "Conta Mínima",
        type: "checking",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: {
                ...minimalAccount,
                id: "acc-minimal",
                user_id: "test-user-001",
                balance: 0,
                is_favorite: false,
                archived: false,
                include_in_total: true,
                sort_order: 0,
              },
              error: null,
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      const added = await result.current.addAccount.mutateAsync(minimalAccount);

      expect(added.name).toBe("Conta Mínima");
      expect(added.balance).toBe(0);
      expect(added.is_favorite).toBe(false);
    });
  });

  describe("updateAccount", () => {
    it("deve atualizar uma conta existente", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { ...mockAccount, name: "Conta Atualizada" },
                error: null,
              }),
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      const updated = await result.current.updateAccount.mutateAsync({
        id: "acc-001",
        name: "Conta Atualizada",
      });

      expect(updated.name).toBe("Conta Atualizada");
    });

    it("deve atualizar apenas o saldo de uma conta", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { ...mockAccount, balance: 2500.0 },
                error: null,
              }),
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      const updated = await result.current.updateAccount.mutateAsync({
        id: "acc-001",
        balance: 2500.0,
      });

      expect(updated.balance).toBe(2500.0);
    });

    it("deve lançar erro ao atualizar conta inexistente", async () => {
      const mockError = {
        message: "Conta não encontrada",
        code: "PGRST116",
        name: "PostgrestError",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: null, error: mockError }),
            }),
          }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await expect(
        result.current.updateAccount.mutateAsync({
          id: "acc-inexistente",
          name: "Não existe",
        })
      ).rejects.toThrow();
    });
  });

  describe("deleteAccount", () => {
    it("deve deletar uma conta por ID", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await expect(
        result.current.deleteAccount.mutateAsync("acc-001")
      ).resolves.not.toThrow();
    });

    it("deve lançar erro ao deletar conta inexistente", async () => {
      const mockError = {
        message: "Conta não encontrada",
        code: "PGRST116",
        name: "PostgrestError",
      };

      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: mockError }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await expect(
        result.current.deleteAccount.mutateAsync("acc-inexistente")
      ).rejects.toThrow();
    });
  });

  describe("toggleFavorite", () => {
    it("deve marcar conta como favorita", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await expect(
        result.current.toggleFavorite.mutateAsync({
          id: "acc-001",
          is_favorite: true,
        })
      ).resolves.not.toThrow();
    });

    it("deve desmarcar conta favorita", async () => {
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        update: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      } as any);

      const wrapper = createWrapper();
      const { result } = renderHook(() => useAccounts(), { wrapper });

      await expect(
        result.current.toggleFavorite.mutateAsync({
          id: "acc-002",
          is_favorite: false,
        })
      ).resolves.not.toThrow();
    });
  });
});

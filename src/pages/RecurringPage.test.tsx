import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// === ALL MOCKS ===
vi.mock("react-router-dom", () => ({ useNavigate: vi.fn(() => vi.fn()) }));
vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...props }: any) => <div {...props}>{children}</div> },
  AnimatePresence: ({ children }: any) => children,
}));
vi.mock("@/components/ui/skeleton", () => ({ Skeleton: ({ className }: any) => <div data-skeleton className={className} /> }));
vi.mock("@/components/ui/button", () => ({ Button: ({ children, onClick, variant }: any) => <button onClick={onClick} data-variant={variant}>{children}</button> }));
vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn(() => ({ toast: vi.fn() })) }));

import * as authCtx from "@/contexts/AuthContext";
import * as txH from "@/features/transactions/hooks/useTransactions";
import * as profH from "@/hooks/useProfile";

const mockRecurringTxs = [
  { id: "tx-r1", type: "income", description: "Salário", amount: 5000, date: "2024-04-01", category_id: "c1", account_id: "a1", card_id: null, paid: true, is_recurring: true, recurrence_type: "monthly", recurrence_end: null, notes: null, tags: [], user_id: "u1", created_at: "2024-04-01", updated_at: "2024-04-01", category: { id: "c1", name: "Salário", icon: "💰", color: "#2ECC71" } },
  { id: "tx-r2", type: "expense", description: "Netflix", amount: 39.9, date: "2024-04-05", category_id: "c2", account_id: "a1", card_id: null, paid: true, is_recurring: true, recurrence_type: "monthly", recurrence_end: null, notes: null, tags: [], user_id: "u1", created_at: "2024-04-05", updated_at: "2024-04-05", category: { id: "c2", name: "Entretenimento", icon: "🎬", color: "#FF6B6B" } },
  { id: "tx-r3", type: "expense", description: "Spotify", amount: 19.9, date: "2024-04-10", category_id: "c2", account_id: "a1", card_id: null, paid: true, is_recurring: true, recurrence_type: "monthly", recurrence_end: null, notes: null, tags: [], user_id: "u1", created_at: "2024-04-10", updated_at: "2024-04-10", category: { id: "c2", name: "Entretenimento", icon: "🎬", color: "#FF6B6B" } },
];

function commonMocks(overrides?: { isLoading?: boolean; txs?: any[] }) {
  const { isLoading = false, txs = mockRecurringTxs } = overrides || {};
  vi.spyOn(authCtx, "useAuth").mockReturnValue({ user: { id: "u1", email: "t@t.com", app_metadata: {}, user_metadata: {}, aud: "a", created_at: "2024-01-01" }, session: null, loading: false, signUp: vi.fn(), signIn: vi.fn(), signOut: vi.fn() });
  vi.spyOn(txH, "useTransactions").mockReturnValue({ allTransactions: txs, transactions: txs, isLoading, isError: false, refetch: vi.fn(), updateTransaction: { mutateAsync: vi.fn().mockResolvedValue({}) }, addTransaction: { mutateAsync: vi.fn() }, deleteTransaction: { mutateAsync: vi.fn() }, togglePaid: { mutateAsync: vi.fn() }, duplicateTransaction: { mutateAsync: vi.fn() }, bulkUpdateCategory: { mutateAsync: vi.fn() }, bulkAddTag: { mutateAsync: vi.fn() }, bulkTogglePaid: { mutateAsync: vi.fn() }, bulkDelete: { mutateAsync: vi.fn() }, reverseTransaction: { mutateAsync: vi.fn() } } as any);
  vi.spyOn(profH, "useProfile").mockReturnValue({ profile: null, isLoading: false } as any);
}

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  return ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("RecurringPage", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("1. renderiza transacoes recorrentes agrupadas", async () => {
    commonMocks();
    const { default: RecurringPage } = await import("@/pages/RecurringPage");
    render(<RecurringPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Recorrências")).toBeInTheDocument(); });
    expect(screen.getByText("Salário")).toBeInTheDocument();
    expect(screen.getByText("Netflix")).toBeInTheDocument();
  });

  it("2. toggle ativa/desativa recorrencia", async () => {
    commonMocks();
    const { default: RecurringPage } = await import("@/pages/RecurringPage");
    render(<RecurringPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Recorrências")).toBeInTheDocument(); });
    // Pause/Play buttons should exist
    const pauseBtns = screen.getAllByTitle("Pausar");
    expect(pauseBtns.length).toBeGreaterThan(0);
  });

  it("3. totais de income/expense recorrentes aparecem", async () => {
    commonMocks();
    const { default: RecurringPage } = await import("@/pages/RecurringPage");
    render(<RecurringPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Recorrências")).toBeInTheDocument(); });
    // Summary cards
    expect(screen.getByText("Receitas Fixas")).toBeInTheDocument();
    expect(screen.getByText("Despesas Fixas")).toBeInTheDocument();
    expect(screen.getByText("Saldo Fixo")).toBeInTheDocument();
  });

  it("4. empty state quando sem recorrentes", async () => {
    commonMocks({ txs: [] });
    const { default: RecurringPage } = await import("@/pages/RecurringPage");
    render(<RecurringPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Recorrências")).toBeInTheDocument(); });
    expect(screen.getByText(/nenhuma transação recorrente/i)).toBeInTheDocument();
  });
});

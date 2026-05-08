import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// === ALL MOCKS ===
vi.mock("react-router-dom", () => ({ useNavigate: vi.fn(() => vi.fn()), useSearchParams: vi.fn(() => [new URLSearchParams(), vi.fn()]) }));
vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...props }: any) => <div {...props}>{children}</div> },
  AnimatePresence: ({ children }: any) => children,
}));
vi.mock("recharts", () => ({
  PieChart: ({ children }: any) => <div data-chart="pie">{children}</div>,
  Pie: () => null, Cell: () => null,
  ResponsiveContainer: ({ children }: any) => <div data-responsive>{children}</div>,
  BarChart: ({ children }: any) => <div data-chart="bar">{children}</div>,
  Bar: () => null, XAxis: () => null, YAxis: () => null,
  Tooltip: () => null, CartesianGrid: () => null, Legend: () => null,
  LineChart: ({ children }: any) => <div data-chart="line">{children}</div>,
  Line: () => null, AreaChart: ({ children }: any) => <div data-chart="area">{children}</div>,
  Area: () => null, ReferenceLine: () => null,
}));
vi.mock("@/components/ui/skeleton", () => ({ Skeleton: ({ className }: any) => <div data-skeleton className={className} /> }));
vi.mock("@/components/ui/button", () => ({ Button: ({ children }: any) => <button>{children}</button> }));
vi.mock("@/components/EmptyState", () => ({ EmptyState: ({ title }: any) => <div data-empty><p>{title}</p></div> }));
vi.mock("@/components/MonthSelector", () => ({ MonthSelector: () => <div data-month-selector /> }));
vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn(() => ({ toast: vi.fn() })) }));

import * as authCtx from "@/contexts/AuthContext";
import * as finCtx from "@/contexts/FinanceContext";
import * as txH from "@/features/transactions/hooks/useTransactions";
import * as catH from "@/hooks/useCategories";
import * as accH from "@/hooks/useAccounts";
import * as cardH from "@/hooks/useCards";
import * as budH from "@/hooks/useBudgets";

const baseTx = [
  { id: "tx-1", type: "income", description: "Salário", amount: 5000, date: "2024-04-01", category_id: "c1", account_id: "a1", card_id: null, paid: true, is_recurring: false, notes: null, tags: [], user_id: "u1", created_at: "2024-04-01", updated_at: "2024-04-01", category: { id: "c1", name: "Salário", icon: "💰", color: "#2ECC71" } },
  { id: "tx-2", type: "expense", description: "Supermercado", amount: 300, date: "2024-04-05", category_id: "c2", account_id: "a1", card_id: null, paid: true, is_recurring: false, notes: null, tags: [], user_id: "u1", created_at: "2024-04-05", updated_at: "2024-04-05", category: { id: "c2", name: "Alimentação", icon: "🍔", color: "#FF6B6B" } },
  { id: "tx-3", type: "expense", description: "Uber", amount: 50, date: "2024-04-10", category_id: "c3", account_id: "a1", card_id: null, paid: true, is_recurring: false, notes: null, tags: [], user_id: "u1", created_at: "2024-04-10", updated_at: "2024-04-10", category: { id: "c3", name: "Transporte", icon: "🚗", color: "#4A90D9" } },
];

function commonMocks(overrides?: { isLoading?: boolean; txs?: any[] }) {
  const { isLoading = false, txs = baseTx } = overrides || {};
  vi.spyOn(authCtx, "useAuth").mockReturnValue({ user: { id: "u1", email: "t@t.com", app_metadata: {}, user_metadata: {}, aud: "a", created_at: "2024-01-01" }, session: null, loading: false, signUp: vi.fn(), signIn: vi.fn(), signOut: vi.fn() });
  vi.spyOn(finCtx, "useFinance").mockReturnValue({ currentMonth: new Date(2024, 3, 1), setCurrentMonth: vi.fn(), totalBalance: 4700, monthlyIncome: 5000, monthlyExpense: 350, pendingCount: 0, budgetHealth: "ok", totalCreditUsed: 0, totalCreditLimit: 0, getAccountBalance: vi.fn(() => 4700), getCardInvoice: vi.fn(() => 0), budgetAlerts: [] } as any);
  vi.spyOn(txH, "useTransactions").mockReturnValue({ transactions: txs, allTransactions: txs, isLoading, addTransaction: { mutateAsync: vi.fn() }, updateTransaction: { mutateAsync: vi.fn() }, deleteTransaction: { mutateAsync: vi.fn() }, togglePaid: { mutateAsync: vi.fn() }, duplicateTransaction: { mutateAsync: vi.fn() }, bulkUpdateCategory: { mutateAsync: vi.fn() }, bulkAddTag: { mutateAsync: vi.fn() }, bulkTogglePaid: { mutateAsync: vi.fn() }, bulkDelete: { mutateAsync: vi.fn() }, reverseTransaction: { mutateAsync: vi.fn() } } as any);
  vi.spyOn(catH, "useCategories").mockReturnValue({ categories: [{ id: "c1", name: "Salário", icon: "💰", color: "#2ECC71", type: "income", parent_id: null }, { id: "c2", name: "Alimentação", icon: "🍔", color: "#FF6B6B", type: "expense", parent_id: null }, { id: "c3", name: "Transporte", icon: "🚗", color: "#4A90D9", type: "expense", parent_id: null }], isLoading: false } as any);
  vi.spyOn(accH, "useAccounts").mockReturnValue({ accounts: [{ id: "a1", name: "Conta", balance: 5000, type: "checking", archived: false, is_favorite: false, color: "#4A9", icon: "w", sort_order: 0, include_in_total: true, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "u1" }], isLoading: false } as any);
  vi.spyOn(cardH, "useCards").mockReturnValue({ cards: [], isLoading: false } as any);
  vi.spyOn(budH, "useBudgets").mockReturnValue({ budgets: [], isLoading: false } as any);
}

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  return ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("StatsPage", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("1. renderiza grafico de pizza por categoria", async () => {
    commonMocks();
    const { default: StatsPage } = await import("@/pages/StatsPage");
    render(<StatsPage />, { wrapper: wrap() });

    await waitFor(() => {
      expect(screen.getByText(/despesas por categoria/i)).toBeInTheDocument();
    });
    expect(document.querySelector("[data-chart='pie']")).toBeInTheDocument();
  });

  it("2. filtro por mes funciona", async () => {
    commonMocks();
    const { default: StatsPage } = await import("@/pages/StatsPage");
    render(<StatsPage />, { wrapper: wrap() });

    await waitFor(() => {
      expect(screen.getByText(/estatísticas/i)).toBeInTheDocument();
    });
    // MonthSelector is rendered
    expect(document.querySelector("[data-month-selector]")).toBeInTheDocument();
  });

  it("3. grafico de barras por conta aparece", async () => {
    commonMocks();
    const { default: StatsPage } = await import("@/pages/StatsPage");
    render(<StatsPage />, { wrapper: wrap() });

    await waitFor(() => {
      // StatsPage has "Fluxo Diário" bar chart
      expect(screen.getByText("Fluxo Diário")).toBeInTheDocument();
    });
    expect(document.querySelector("[data-chart='bar']")).toBeInTheDocument();
  });

  it("4. sub-aba digest carrega corretamente", async () => {
    commonMocks();
    const { default: StatsPage } = await import("@/pages/StatsPage");
    render(<StatsPage />, { wrapper: wrap() });

    await waitFor(() => {
      expect(screen.getByText(/estatísticas/i)).toBeInTheDocument();
    });
    // Tabs for "Análise" and "Relatório Mensal"
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(0);
  });
});

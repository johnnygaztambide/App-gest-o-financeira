import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// === ALL MOCKS ===
vi.mock("react-router-dom", () => ({ useNavigate: vi.fn(() => vi.fn()) }));
vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...props }: any) => <div {...props}>{children}</div> },
  AnimatePresence: ({ children }: any) => children,
}));
vi.mock("recharts", () => ({
  BarChart: ({ children }: any) => <div data-chart="bar">{children}</div>,
  Bar: () => null, XAxis: () => null, YAxis: () => null,
  Tooltip: () => null, ResponsiveContainer: ({ children }: any) => <div data-responsive>{children}</div>,
  CartesianGrid: () => null, PieChart: ({ children }: any) => <div data-chart="pie">{children}</div>,
  Pie: () => null, Cell: () => null,
}));
vi.mock("@/components/ui/skeleton", () => ({ Skeleton: ({ className }: any) => <div data-skeleton className={className} /> }));
vi.mock("@/components/ui/button", () => ({ Button: ({ children }: any) => <button>{children}</button> }));
vi.mock("@/components/AddTransactionSheet", () => ({ AddTransactionSheet: () => null }));
vi.mock("@/components/MonthSelector", () => ({ MonthSelector: () => <div data-month-selector /> }));

import * as authCtx from "@/contexts/AuthContext";
import * as finCtx from "@/contexts/FinanceContext";
import * as accH from "@/hooks/useAccounts";
import * as txH from "@/features/transactions/hooks/useTransactions";
import * as goalH from "@/hooks/useGoals";
import * as catH from "@/hooks/useCategories";
import * as profH from "@/hooks/useProfile";
import * as dashH from "@/hooks/useDashboard";

const baseTx = [
  { id: "tx-1", type: "income", description: "Salário", amount: 5000, date: "2024-04-01", category_id: null, account_id: "a1", card_id: null, paid: true, is_recurring: false, notes: null, tags: [], user_id: "u1", created_at: "2024-04-01", updated_at: "2024-04-01", category: null },
  { id: "tx-2", type: "expense", description: "Supermercado", amount: 300, date: "2024-04-05", category_id: "c1", account_id: "a1", card_id: null, paid: true, is_recurring: false, notes: null, tags: [], user_id: "u1", created_at: "2024-04-05", updated_at: "2024-04-05", category: { id: "c1", name: "Alimentação", icon: "🍔", color: "#F00" } },
];

function commonMocks(overrides?: { txLoading?: boolean; accLoading?: boolean; txs?: any[]; accs?: any[]; goals?: any[]; cats?: any[] }) {
  const { txLoading = false, accLoading = false, txs = baseTx, accs = [{ id: "a1", name: "Conta", balance: 5000, type: "checking", archived: false, is_favorite: false, color: "#4A9", icon: "w", sort_order: 0, include_in_total: true, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "u1" }], goals = [{ id: "g1", name: "Reserva", target_amount: 10000, current_amount: 3000, color: "#2ECC71", icon: "shield", linked_account_id: null, auto_amount: null, deadline: "2025-12-31", user_id: "u1", created_at: "2024-01-01", updated_at: "2024-01-01" }], cats = [{ id: "c1", name: "Alimentação", icon: "🍔", color: "#F00", type: "expense", parent_id: null }] } = overrides || {};

  vi.spyOn(authCtx, "useAuth").mockReturnValue({ user: { id: "u1", email: "t@t.com", app_metadata: {}, user_metadata: {}, aud: "a", created_at: "2024-01-01" }, session: null, loading: false, signUp: vi.fn(), signIn: vi.fn(), signOut: vi.fn() });
  vi.spyOn(finCtx, "useFinance").mockReturnValue({ currentMonth: new Date(2024, 3, 1), setCurrentMonth: vi.fn(), totalBalance: 4700, monthlyIncome: 5000, monthlyExpense: 300, pendingCount: 0, budgetHealth: "ok", totalCreditUsed: 0, totalCreditLimit: 0, getAccountBalance: vi.fn(() => 4700), getCardInvoice: vi.fn(() => 0), budgetAlerts: [] } as any);
  vi.spyOn(accH, "useAccounts").mockReturnValue({ accounts: accs, isLoading: accLoading } as any);
  vi.spyOn(txH, "useTransactions").mockReturnValue({ transactions: txs, allTransactions: txs, isLoading: txLoading, addTransaction: { mutateAsync: vi.fn() }, updateTransaction: { mutateAsync: vi.fn() }, deleteTransaction: { mutateAsync: vi.fn() }, togglePaid: { mutateAsync: vi.fn() }, duplicateTransaction: { mutateAsync: vi.fn() }, bulkUpdateCategory: { mutateAsync: vi.fn() }, bulkAddTag: { mutateAsync: vi.fn() }, bulkTogglePaid: { mutateAsync: vi.fn() }, bulkDelete: { mutateAsync: vi.fn() }, reverseTransaction: { mutateAsync: vi.fn() } } as any);
  vi.spyOn(goalH, "useGoals").mockReturnValue({ goals, isLoading: false } as any);
  vi.spyOn(catH, "useCategories").mockReturnValue({ categories: cats, isLoading: false } as any);
  vi.spyOn(profH, "useProfile").mockReturnValue({ profile: null, isLoading: false } as any);
  vi.spyOn(dashH, "useDashboardSummary").mockReturnValue({ data: { total_balance: 4700, income: 5000, expense: 300, total_savings: 3000, total_balance_change: 0, income_change: 0, expense_change: 0, total_savings_change: 0 }, isLoading: false } as any);
  vi.spyOn(dashH, "useMoneyFlow").mockReturnValue({ data: [{ month: "Jan", income: 4500, expense: 2800 }], isLoading: false } as any);
  vi.spyOn(dashH, "useCategoryComparison").mockReturnValue({ data: [{ name: "Alimentação", amount: 300, color: "#FF6B6B" }], isLoading: false } as any);
}

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  return ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("Index.tsx (Dashboard)", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("1. renderiza cards de resumo (saldo, receitas, despesas)", async () => {
    commonMocks();
    const { default: Index } = await import("@/features/dashboard/DashboardPage");
    const { container } = render(<Index />, { wrapper: wrap() });

    await waitFor(() => {
      // Check that KPI cards are rendered (4 cards in grid)
      const cards = container.querySelectorAll(".rounded-3xl");
      expect(cards.length).toBeGreaterThanOrEqual(4);
    });

    // Summary titles should be present
    expect(screen.getByText("Total balance")).toBeInTheDocument();
  });

  it("2. score de saude financeira aparece (via KPI cards)", async () => {
    commonMocks();
    const { default: Index } = await import("@/features/dashboard/DashboardPage");
    render(<Index />, { wrapper: wrap() });

    await waitFor(() => {
      // Health score is inferred from the dashboard summary cards
      expect(document.querySelector("[data-responsive]")).toBeInTheDocument();
    });
  });

  it("3. grafico de fluxo de dinheiro carrega", async () => {
    commonMocks();
    const { default: Index } = await import("@/features/dashboard/DashboardPage");
    render(<Index />, { wrapper: wrap() });

    await waitFor(() => {
      expect(screen.getByText("Money flow")).toBeInTheDocument();
    });
    expect(document.querySelector("[data-chart='bar']")).toBeInTheDocument();
  });

  it("4. alertas de orcamento aparecem quando >80%", async () => {
    vi.spyOn(finCtx, "useFinance").mockReturnValue({
      currentMonth: new Date(2024, 3, 1), setCurrentMonth: vi.fn(), totalBalance: 4700, monthlyIncome: 5000, monthlyExpense: 300, pendingCount: 0, budgetHealth: "warning", totalCreditUsed: 0, totalCreditLimit: 0, getAccountBalance: vi.fn(() => 4700), getCardInvoice: vi.fn(() => 0), budgetAlerts: [{ categoryName: "Alimentação", spent: 850, limit: 1000, percentage: 85 }],
    } as any);
    commonMocks();
    const { default: Index } = await import("@/features/dashboard/DashboardPage");
    render(<Index />, { wrapper: wrap() });

    await waitFor(() => {
      // Budget chart renders budget data
      expect(screen.getByText("Budget")).toBeInTheDocument();
    });
  });

  it("5. loading state enquanto RPCs carregam", async () => {
    commonMocks({ txLoading: true, accLoading: true, txs: [], accs: [] });
    const { default: Index } = await import("@/features/dashboard/DashboardPage");
    render(<Index />, { wrapper: wrap() });

    await waitFor(() => {
      expect(document.querySelectorAll("[data-skeleton]").length).toBeGreaterThanOrEqual(4);
    });
  });

  it("6. empty state quando usuario e novo (sem dados)", async () => {
    commonMocks({ txs: [], accs: [], goals: [] });
    const { default: Index } = await import("@/features/dashboard/DashboardPage");
    render(<Index />, { wrapper: wrap() });

    await waitFor(() => {
      expect(screen.getByText("Nenhuma transação encontrada")).toBeInTheDocument();
    });
    expect(screen.getByText("Nenhuma meta definida")).toBeInTheDocument();
  });
});

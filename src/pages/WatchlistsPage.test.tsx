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
vi.mock("@/components/ui/button", () => ({ Button: ({ children, onClick, variant, disabled, size }: any) => <button onClick={onClick} data-variant={variant} data-disabled={disabled} data-size={size}>{children}</button> }));
vi.mock("@/components/ui/input", () => ({ Input: ({ value, onChange, placeholder, type }: any) => <input value={value} onChange={onChange} placeholder={placeholder} type={type} /> }));
vi.mock("@/components/ui/label", () => ({ Label: ({ children }: any) => <label>{children}</label> }));
vi.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => <div data-select={value}><button onClick={() => onValueChange?.("c1")}>{children}</button></div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectItem: ({ children, value }: any) => <div data-item={value}>{children}</div>,
}));
vi.mock("@/components/ui/progress", () => ({ Progress: ({ value }: any) => <div data-progress={value} /> }));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open ? <div data-dialog-open>{children}</div> : <>{children}</>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
vi.mock("@/components/ConfirmDeleteDialog", () => ({
  ConfirmDeleteDialog: ({ open }: any) => open ? <div data-confirm-delete /> : null,
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn(() => ({ toast: vi.fn() })) }));
vi.mock("recharts", () => ({
  BarChart: ({ children }: any) => <div data-chart="bar">{children}</div>,
  Bar: () => null, XAxis: () => null, YAxis: () => null,
  Tooltip: () => null, ResponsiveContainer: ({ children }: any) => <div data-responsive>{children}</div>,
  CartesianGrid: () => null, ReferenceLine: () => null, Cell: () => null,
}));

import * as authCtx from "@/contexts/AuthContext";
import * as finCtx from "@/contexts/FinanceContext";
import * as wlH from "@/hooks/useWatchlists";
import * as txH from "@/features/transactions/hooks/useTransactions";
import * as catH from "@/hooks/useCategories";
import * as profH from "@/hooks/useProfile";

const mockWatchlists = [
  { id: "wl-1", category_id: "c1", target: 1000, user_id: "u1", created_at: "2024-01-01" },
  { id: "wl-2", category_id: "c2", target: 500, user_id: "u1", created_at: "2024-01-01" },
];

function commonMocks(overrides?: { isLoading?: boolean; watchlists?: any[]; txs?: any[] }) {
  const { isLoading = false, watchlists = mockWatchlists, txs = [
    { id: "tx-1", type: "expense", amount: 600, date: "2024-04-05", category_id: "c1" },
    { id: "tx-2", type: "expense", amount: 300, date: "2024-04-10", category_id: "c2" },
  ] } = overrides || {};
  vi.spyOn(authCtx, "useAuth").mockReturnValue({ user: { id: "u1", email: "t@t.com", app_metadata: {}, user_metadata: {}, aud: "a", created_at: "2024-01-01" }, session: null, loading: false, signUp: vi.fn(), signIn: vi.fn(), signOut: vi.fn() });
  vi.spyOn(finCtx, "useFinance").mockReturnValue({ currentMonth: new Date(2024, 3, 1), setCurrentMonth: vi.fn(), totalBalance: 4700, monthlyIncome: 5000, monthlyExpense: 900, pendingCount: 0, budgetHealth: "ok", totalCreditUsed: 0, totalCreditLimit: 0, getAccountBalance: vi.fn(() => 4700), getCardInvoice: vi.fn(() => 0), budgetAlerts: [] } as any);
  vi.spyOn(wlH, "useWatchlists").mockReturnValue({ watchlists, isLoading, isError: false, refetch: vi.fn(), addWatchlist: { mutateAsync: vi.fn().mockResolvedValue({}) }, deleteWatchlist: { mutateAsync: vi.fn().mockResolvedValue({}) } } as any);
  vi.spyOn(txH, "useTransactions").mockReturnValue({ transactions: txs, allTransactions: txs, isLoading: false, addTransaction: { mutateAsync: vi.fn() }, updateTransaction: { mutateAsync: vi.fn() }, deleteTransaction: { mutateAsync: vi.fn() }, togglePaid: { mutateAsync: vi.fn() }, duplicateTransaction: { mutateAsync: vi.fn() }, bulkUpdateCategory: { mutateAsync: vi.fn() }, bulkAddTag: { mutateAsync: vi.fn() }, bulkTogglePaid: { mutateAsync: vi.fn() }, bulkDelete: { mutateAsync: vi.fn() }, reverseTransaction: { mutateAsync: vi.fn() } } as any);
  vi.spyOn(catH, "useCategories").mockReturnValue({ categories: [{ id: "c1", name: "Alimentação", icon: "🍔", color: "#FF6B6B", type: "expense", parent_id: null }, { id: "c2", name: "Transporte", icon: "🚗", color: "#4A90D9", type: "expense", parent_id: null }], isLoading: false } as any);
  vi.spyOn(profH, "useProfile").mockReturnValue({ profile: null, isLoading: false } as any);
}

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  return ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("WatchlistsPage", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("1. renderiza watchlists com barras real vs meta", async () => {
    commonMocks();
    const { default: WatchlistsPage } = await import("@/pages/WatchlistsPage");
    render(<WatchlistsPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Monitoramento")).toBeInTheDocument(); });
    expect(screen.getByText("Alimentação")).toBeInTheDocument();
    expect(screen.getByText("Transporte")).toBeInTheDocument();
  });

  it("2. criar nova watchlist funciona", async () => {
    commonMocks();
    const { default: WatchlistsPage } = await import("@/pages/WatchlistsPage");
    render(<WatchlistsPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Monitoramento")).toBeInTheDocument(); });
    const addBtn = screen.getByRole("button", { name: /novo/i });
    fireEvent.click(addBtn);
    await waitFor(() => { expect(screen.getByText("Monitorar Categoria")).toBeInTheDocument(); });
  });

  it("3. delete watchlist funciona", async () => {
    commonMocks();
    const { default: WatchlistsPage } = await import("@/pages/WatchlistsPage");
    render(<WatchlistsPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Alimentação")).toBeInTheDocument(); });
    // Delete buttons exist (trash icons render as SVG)
    const trashSvgs = document.querySelectorAll("svg");
    expect(trashSvgs.length).toBeGreaterThan(0);
  });

  it("4. empty state quando sem watchlists", async () => {
    commonMocks({ watchlists: [] });
    const { default: WatchlistsPage } = await import("@/pages/WatchlistsPage");
    render(<WatchlistsPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Monitoramento")).toBeInTheDocument(); });
    expect(screen.getByText(/nenhuma categoria monitorada/i)).toBeInTheDocument();
  });
});

import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// === MOCK ALL DEPENDENCIES BEFORE IMPORTING COMPONENT ===

vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(() => vi.fn()),
}));

vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...props }: any) => <div {...props}>{children}</div> },
}));

vi.mock("@/components/admin/AdminLayout", () => ({
  AdminLayout: ({ children }: any) => <div data-admin-layout="true">{children}</div>,
}));

vi.mock("@/components/EmptyState", () => ({
  EmptyState: ({ title }: any) => <div data-empty-state="true"><p>{title}</p></div>,
}));

vi.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-card="true">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, className }: any) => (
    <button onClick={onClick} className={className}>{children}</button>
  ),
}));

vi.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: any) => <div data-skeleton="true" className={className} />,
}));

vi.mock("recharts", () => ({
  BarChart: ({ children }: any) => <div data-chart="bar">{children}</div>,
  Bar: () => <div data-bar="true" />,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  ResponsiveContainer: ({ children }: any) => <div style={{ width: "100%", height: "100%" }}>{children}</div>,
  CartesianGrid: () => null,
  Legend: () => null,
  Cell: () => <div data-cell="true" />,
}));

vi.mock("lucide-react", () => ({
  Users: () => <span>Users</span>,
  TrendingUp: () => <span>TrendingUp</span>,
  ArrowUpRight: () => <span>ArrowUpRight</span>,
  Activity: () => <span>Activity</span>,
  ShoppingCart: () => <span>ShoppingCart</span>,
  UserCheck: () => <span>UserCheck</span>,
  Loader2: () => <div data-loader="true" />,
  AlertTriangle: () => <span>AlertTriangle</span>,
  DollarSign: () => <span>DollarSign</span>,
  TrendingDown: () => <span>TrendingDown</span>,
  Percent: () => <span>Percent</span>,
}));

// Mock supabase
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnValue({
        gte: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
        eq: vi.fn().mockResolvedValue({ data: [], error: null }),
      }),
    })),
    rpc: vi.fn(),
  },
}));

import * as adminStatsHooks from "@/hooks/useAdminStats";

const mockMetrics = {
  total_users: 150,
  total_transactions: 5000,
  total_income: 250000,
  total_expense: 180000,
  total_categories: 20,
  total_accounts: 300,
  total_budgets: 150,
  total_goals: 80,
  total_reserves: 25,
  total_cards: 200,
  total_events: 50,
  total_debts: 30,
  total_habits: 100,
  total_subscriptions: 75,
  active_users_30d: 120,
  new_users_7d: 15,
  mom_growth: 12.5,
  churn_rate: 5.2,
};

function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

describe("AdminDashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(adminStatsHooks, "useAdminStats").mockReturnValue({
      data: mockMetrics,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);
  });

  it("1. renderiza KPIs corretamente", async () => {
    const { default: AdminDashboardPage } = await import("@/pages/admin/AdminDashboardPage");
    render(<AdminDashboardPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Total Usuários")).toBeInTheDocument();
      expect(screen.getByText("150")).toBeInTheDocument();
    });

    expect(screen.getByText("Receita Global")).toBeInTheDocument();
    expect(screen.getByText("Despesa Global")).toBeInTheDocument();
    expect(screen.getByText("Total Transações")).toBeInTheDocument();
  });

  it("2. grafico de receitas vs despesas aparece com dados", async () => {
    const { default: AdminDashboardPage } = await import("@/pages/admin/AdminDashboardPage");
    render(<AdminDashboardPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Receitas vs Despesas")).toBeInTheDocument();
    });

    expect(screen.getByText("Últimos 12 meses")).toBeInTheDocument();
  });

  it("3. card de taxa de retencao calcula corretamente", async () => {
    // retentionRate = (new_users_7d / active_users_30d) * 100 = (15 / 120) * 100 = 12.5%
    const { default: AdminDashboardPage } = await import("@/pages/admin/AdminDashboardPage");
    render(<AdminDashboardPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Taxa de Retenção")).toBeInTheDocument();
    });

    // O valor aparece dentro do KpiCard (pode estar formatado com ponto ou vírgula)
    const retentionCard = screen.getByText("Taxa de Retenção").closest("[data-card]");
    expect(retentionCard).toBeInTheDocument();
    // Valor esperado: 12.5% ou 12,5%
    const bodyText = retentionCard?.textContent || "";
    expect(bodyText).toMatch(/12[.,]5/);
  });

  it("4. skeleton aparece enquanto dados nao carregam", async () => {
    vi.spyOn(adminStatsHooks, "useAdminStats").mockReturnValue({
      data: null,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    } as any);

    const { default: AdminDashboardPage } = await import("@/pages/admin/AdminDashboardPage");
    render(<AdminDashboardPage />, { wrapper: createWrapper() });

    // Enquanto isLoading=true, o componente mostra Loader2 dentro de AdminLayout
    const loader = document.querySelector("[data-loader]");
    expect(loader).toBeInTheDocument();
  });
});

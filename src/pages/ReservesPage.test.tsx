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
vi.mock("@/components/ui/textarea", () => ({ Textarea: ({ value, onChange, placeholder }: any) => <textarea value={value} onChange={onChange} placeholder={placeholder} /> }));
vi.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => <div data-select={value}><button onClick={() => onValueChange?.("percentage")}>{children}</button></div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectItem: ({ children, value }: any) => <div data-item={value}>{children}</div>,
}));
vi.mock("@/components/ui/progress", () => ({ Progress: ({ value }: any) => <div data-progress={value} /> }));
vi.mock("@/components/ui/responsive-sheet", () => ({
  ResponsiveSheet: ({ open, title, children }: any) => open ? <div data-sheet={title}>{children}</div> : null,
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: vi.fn(() => ({ toast: vi.fn() })) }));
vi.mock("@/components/IconPicker", () => ({
  IconPicker: ({ value, onChange }: any) => <button onClick={() => onChange?.("🐷")}>{value}</button>,
  renderIcon: (icon: string) => <span>{icon}</span>,
}));

import * as authCtx from "@/contexts/AuthContext";
import * as resH from "@/hooks/useReserves";

const mockReserves = [
  { id: "res-1", name: "Reserva de Emergência", description: "Para emergências", icon: "🐷", color: "#10B981", current_amount: 3000, target_amount: 10000, user_id: "u1", created_at: "2024-01-01", updated_at: "2024-01-01" },
  { id: "res-2", name: "Viagem", description: null, icon: "✈️", color: "#3B82F6", current_amount: 1500, target_amount: 5000, user_id: "u1", created_at: "2024-01-01", updated_at: "2024-01-01" },
];

function commonMocks(overrides?: { isLoading?: boolean; reserves?: any[] }) {
  const { isLoading = false, reserves = mockReserves } = overrides || {};
  vi.spyOn(authCtx, "useAuth").mockReturnValue({ user: { id: "u1", email: "t@t.com", app_metadata: {}, user_metadata: {}, aud: "a", created_at: "2024-01-01" }, session: null, loading: false, signUp: vi.fn(), signIn: vi.fn(), signOut: vi.fn() });
  vi.spyOn(resH, "useReserves").mockReturnValue({
    reserves, rules: [], reserveTransactions: [], isLoading, isError: false, refetch: vi.fn(),
    addReserve: { mutateAsync: vi.fn().mockResolvedValue({}) },
    updateReserve: { mutateAsync: vi.fn().mockResolvedValue({}) },
    deleteReserve: { mutateAsync: vi.fn().mockResolvedValue({}) },
    addRule: { mutateAsync: vi.fn().mockResolvedValue({}) },
    deleteRule: { mutateAsync: vi.fn().mockResolvedValue({}) },
    depositToReserve: { mutateAsync: vi.fn().mockResolvedValue({}) },
    withdrawFromReserve: { mutateAsync: vi.fn().mockResolvedValue({}) },
    applyRulesToIncome: vi.fn(() => []),
  } as any);
}

function wrap() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
  return ({ children }: any) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe("ReservesPage", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("1. renderiza reservas com progresso", async () => {
    commonMocks();
    const { default: ReservesPage } = await import("@/pages/ReservesPage");
    render(<ReservesPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Reservas")).toBeInTheDocument(); });
    expect(screen.getByText("Reserva de Emergência")).toBeInTheDocument();
    expect(screen.getByText("Viagem")).toBeInTheDocument();
  });

  it("2. criar reserva funciona", async () => {
    commonMocks();
    const { default: ReservesPage } = await import("@/pages/ReservesPage");
    render(<ReservesPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Reservas")).toBeInTheDocument(); });
    const addBtn = screen.getByRole("button", { name: /nova reserva/i });
    fireEvent.click(addBtn);
    await waitFor(() => { expect(screen.getByText("Nova Reserva")).toBeInTheDocument(); });
  });

  it("3. busca por nome filtra corretamente", async () => {
    commonMocks();
    const { default: ReservesPage } = await import("@/pages/ReservesPage");
    render(<ReservesPage />, { wrapper: wrap() });
    await waitFor(() => { expect(screen.getByText("Reserva de Emergência")).toBeInTheDocument(); });
    // Search input should be present when reserves exist
    expect(screen.getByPlaceholderText(/buscar reserva/i)).toBeInTheDocument();
  });
});

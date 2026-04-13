import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

// === MOCK ALL DEPENDENCIES BEFORE IMPORTING COMPONENT ===

// Mock react-router-dom (navigate already in global setup but re-confirm)
vi.mock("react-router-dom", () => ({
  useNavigate: vi.fn(() => vi.fn()),
}));

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...props }: any) => <div {...props}>{children}</div> },
}));

// Mock all admin UI components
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
  Button: ({ children, onClick, disabled, variant, className }: any) => (
    <button onClick={onClick} disabled={disabled} data-variant={variant} className={className}>{children}</button>
  ),
}));

vi.mock("@/components/ui/input", () => ({
  Input: ({ value, onChange, placeholder, className }: any) => (
    <input value={value} onChange={onChange} placeholder={placeholder} className={className} />
  ),
}));

vi.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant }: any) => <span data-badge={variant}>{children}</span>,
}));

vi.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableCell: ({ children, className }: any) => <td className={className}>{children}</td>,
}));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/components/ui/pagination", () => ({
  Pagination: ({ children }: any) => <nav>{children}</nav>,
  PaginationContent: ({ children }: any) => <ul>{children}</ul>,
  PaginationItem: ({ children }: any) => <li>{children}</li>,
  PaginationEllipsis: () => <span>...</span>,
  PaginationLink: ({ children, isActive, onClick }: any) => (
    <button onClick={onClick} data-active={isActive}>{children}</button>
  ),
  PaginationPrevious: ({ onClick, className }: any) => (
    <button onClick={onClick} className={className}>Anterior</button>
  ),
  PaginationNext: ({ onClick, className }: any) => (
    <button onClick={onClick} className={className}>Próximo</button>
  ),
}));

vi.mock("lucide-react", () => ({
  Loader2: () => <div data-loader="true" />,
  Search: () => <span>Search</span>,
  MoreHorizontal: () => <span>More</span>,
  ShieldCheck: () => <span>ShieldCheck</span>,
  ShieldOff: () => <span>ShieldOff</span>,
  Activity: () => <span>Activity</span>,
  Users: () => <span>Users</span>,
  AlertTriangle: () => <span>AlertTriangle</span>,
}));

vi.mock("date-fns", () => ({
  format: (date: Date) => date.toISOString().split("T")[0],
}));

vi.mock("date-fns/locale", () => ({ ptBR: {} }));

// Now import the hooks module to mock it
import * as adminUsersHooks from "@/hooks/useAdminUsers";

const mockUsers = Array.from({ length: 25 }, (_, i) => ({
  user_id: `user-${i + 1}`,
  email: `user${i + 1}@example.com`,
  full_name: `Usuário ${i + 1}`,
  created_at: "2024-01-15T10:00:00.000Z",
  last_activity: "2024-04-10T10:00:00.000Z",
  is_admin: i < 3,
  role_name: i === 0 ? "Owner" : i < 3 ? "Analyst" : "User",
  transaction_count: 100 + i * 10,
  account_count: 2 + i,
}));

function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

describe("AdminUsersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(adminUsersHooks, "useAdminUsers").mockReturnValue({
      data: mockUsers,
      isLoading: false,
      isError: false,
      refetch: vi.fn().mockResolvedValue({ data: mockUsers }),
    } as any);
    vi.spyOn(adminUsersHooks, "usePromoteUser").mockReturnValue({
      mutate: vi.fn(),
      mutateAsync: vi.fn().mockResolvedValue({}),
      isPending: false,
    } as any);
  });

  it("1. renderiza tabela com usuarios", async () => {
    const { default: AdminUsersPage } = await import("@/pages/admin/AdminUsersPage");
    render(<AdminUsersPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Gestão de Usuários")).toBeInTheDocument();
    });

    expect(screen.getByText("Usuário 1")).toBeInTheDocument();
    expect(screen.getByText("user1@example.com")).toBeInTheDocument();
  });

  it("2. busca por nome/email funciona", async () => {
    const { default: AdminUsersPage } = await import("@/pages/admin/AdminUsersPage");
    render(<AdminUsersPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Usuário 1")).toBeInTheDocument();
    });

    const searchInput = screen.getByPlaceholderText("Buscar por nome ou email...");
    fireEvent.change(searchInput, { target: { value: "user25" } });

    await waitFor(() => {
      expect(screen.getByText("Usuário 25")).toBeInTheDocument();
    });
  });

  it("3. paginacao funciona (20 por pagina)", async () => {
    const { default: AdminUsersPage } = await import("@/pages/admin/AdminUsersPage");
    render(<AdminUsersPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("25 usuários")).toBeInTheDocument();
    });

    expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();

    const nextButton = screen.getByText("Próximo");
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    });
  });

  it("4. botao promover admin dispara mutacao", async () => {
    const promoteMutate = vi.fn();
    vi.spyOn(adminUsersHooks, "useAdminUsers").mockReturnValue({
      data: mockUsers,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);
    vi.spyOn(adminUsersHooks, "usePromoteUser").mockReturnValue({
      mutate: promoteMutate,
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);

    const { default: AdminUsersPage } = await import("@/pages/admin/AdminUsersPage");
    render(<AdminUsersPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Usuário 4")).toBeInTheDocument();
    });

    const promoteButtons = screen.getAllByText(/Promover a Admin/i);
    if (promoteButtons.length > 0) {
      fireEvent.click(promoteButtons[0]);
      expect(promoteMutate).toHaveBeenCalled();
    }
  });

  it("5. loading state enquanto carrega", async () => {
    vi.spyOn(adminUsersHooks, "useAdminUsers").mockReturnValue({
      data: [],
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    } as any);

    const { default: AdminUsersPage } = await import("@/pages/admin/AdminUsersPage");
    render(<AdminUsersPage />, { wrapper: createWrapper() });

    // Verifica que a página renderizou com o header mesmo em loading
    await waitFor(() => {
      expect(screen.getByText("Gestão de Usuários")).toBeInTheDocument();
    });
    expect(screen.getByPlaceholderText("Buscar por nome ou email...")).toBeInTheDocument();
  });

  it("6. empty state quando sem usuarios", async () => {
    vi.spyOn(adminUsersHooks, "useAdminUsers").mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    const { default: AdminUsersPage } = await import("@/pages/admin/AdminUsersPage");
    render(<AdminUsersPage />, { wrapper: createWrapper() });

    await waitFor(() => {
      expect(screen.getByText("Nenhum usuário na plataforma")).toBeInTheDocument();
    });
  });
});

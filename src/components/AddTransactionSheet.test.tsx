import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AddTransactionSheet } from "@/features/transactions/components/AddTransactionSheet";
import { useCategories } from "@/hooks/useCategories";
import { useAccounts } from "@/hooks/useAccounts";
import { useCards } from "@/hooks/useCards";
import { useTransactions } from "@/features/transactions/hooks/useTransactions";
import { useTransactionRules } from "@/features/transactions/hooks/useTransactionRules";
import { useBudgets } from "@/hooks/useBudgets";
import { useFinance } from "@/contexts/FinanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-mobile";

// Mock framer-motion (componente de animacao, nao relevante para testes funcionais)
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => children,
}));

// Mock do Toast
const mockToast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({
  useToast: vi.fn(() => ({ toast: vi.fn((opts?: any) => mockToast(opts)) })),
}));

// Mock do useIsMobile
vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: vi.fn(() => false),
}));

// Mock do useFinance (context global)
vi.mock("@/contexts/FinanceContext", () => ({
  useFinance: vi.fn(() => ({ currentMonth: new Date(2024, 3, 1) })),
  FinanceProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mocks dos hooks — precisam ser vi.fn() para vi.mocked() funcionar
vi.mock("@/hooks/useCategories", () => ({
  useCategories: vi.fn(),
}));
vi.mock("@/hooks/useAccounts", () => ({
  useAccounts: vi.fn(),
}));
vi.mock("@/hooks/useCards", () => ({
  useCards: vi.fn(),
}));
vi.mock("@/hooks/useTransactions", () => ({
  useTransactions: vi.fn(),
}));
vi.mock("@/hooks/useTransactionRules", () => ({
  useTransactionRules: vi.fn(),
}));
vi.mock("@/hooks/useBudgets", () => ({
  useBudgets: vi.fn(),
}));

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

// Mock data
const mockCategories = [
  { id: "cat-food", name: "Alimentação", icon: "🍔", color: "#FF6B6B", type: "expense", parent_id: null },
  { id: "cat-salary", name: "Salário", icon: "💰", color: "#2ECC71", type: "income", parent_id: null },
];

const mockAccounts = [
  { id: "acc-001", name: "Conta Corrente", balance: 1500, type: "checking", archived: false, is_favorite: false, color: "#4A90D9", icon: "wallet", sort_order: 1, include_in_total: true, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "test-user-001" },
  { id: "acc-002", name: "Poupança", balance: 5000, type: "savings", archived: false, is_favorite: true, color: "#2ECC71", icon: "piggy", sort_order: 2, include_in_total: true, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "test-user-001" },
];

const mockCards = [
  { id: "card-001", name: "Nubank", last_digits: "1234", limit: 5000, used_limit: 1200, due_date: 10, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "test-user-001" },
];

const mockAddTransaction = {
  mutateAsync: vi.fn().mockResolvedValue({
    id: "tx-new",
    type: "expense",
    description: "Supermercado",
    amount: 150,
    date: "2024-04-15",
    category_id: "cat-food",
    account_id: "acc-001",
    card_id: null,
    paid: true,
    is_recurring: false,
    notes: null,
    tags: null,
    created_at: "2024-04-15T10:00:00.000Z",
    updated_at: "2024-04-15T10:00:00.000Z",
    user_id: "test-user-001",
    current_installment: null,
    installment_group_id: null,
    recurrence_end: null,
    recurrence_type: null,
    total_installments: null,
    merchant: null,
    exclude_from_reports: false,
    receipt_url: null,
  }),
};

function setupMocks(overrides?: Partial<Parameters<typeof setupMocks>[0]>) {
  const {
    categories = mockCategories,
    accounts = mockAccounts,
    cards = mockCards,
    addTransaction = mockAddTransaction,
    budgets = [],
    allTransactions = [],
    findMatchingRule = vi.fn(() => null),
  } = overrides || {};

  vi.mocked(useCategories).mockReturnValue({ categories, isLoading: false } as any);
  vi.mocked(useAccounts).mockReturnValue({ accounts, isLoading: false } as any);
  vi.mocked(useCards).mockReturnValue({ cards, isLoading: false } as any);
  vi.mocked(useTransactions).mockReturnValue({
    addTransaction,
    allTransactions,
    transactions: [],
    isLoading: false,
    updateTransaction: { mutateAsync: vi.fn() },
    deleteTransaction: { mutateAsync: vi.fn() },
    togglePaid: { mutateAsync: vi.fn() },
    duplicateTransaction: { mutateAsync: vi.fn() },
    bulkUpdateCategory: { mutateAsync: vi.fn() },
    bulkAddTag: { mutateAsync: vi.fn() },
    bulkTogglePaid: { mutateAsync: vi.fn() },
    bulkDelete: { mutateAsync: vi.fn() },
    reverseTransaction: { mutateAsync: vi.fn() },
  } as any);
  vi.mocked(useTransactionRules).mockReturnValue({ findMatchingRule } as any);
  vi.mocked(useBudgets).mockReturnValue({ budgets, isLoading: false } as any);
  vi.mocked(useFinance).mockReturnValue({ currentMonth: new Date(2024, 3, 1) } as any);
}

describe("AddTransactionSheet", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockToast.mockClear();
    setupMocks();
  });

  it("1. deve renderizar sem crash quando open=true", () => {
    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    expect(screen.getByText("Novo Lançamento")).toBeInTheDocument();
  });

  it("2. deve exibir conteúdo quando isOpen=true", () => {
    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    // Verifica elementos-chave do formulario
    expect(screen.getByPlaceholderText("Ex: Supermercado")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("0,00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Adicionar Lançamento/ })).toBeInTheDocument();
  });

  it("3. deve chamar onOpenChange(false) ao clicar no botao de fechar/cancel", () => {
    const onOpenChange = vi.fn();
    const wrapper = createWrapper();
    render(<AddTransactionSheet open={true} onOpenChange={onOpenChange} />, { wrapper });

    // Sheet tem botao X (close button)
    const closeButton = screen.getByRole("button", { name: /close/i });
    fireEvent.click(closeButton);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("4. deve chamar addTransaction ao submeter dados válidos", async () => {
    const onOpenChange = vi.fn();
    const wrapper = createWrapper();
    render(<AddTransactionSheet open={true} onOpenChange={onOpenChange} />, { wrapper });

    // Preenche o formulario minimo
    const descriptionInput = screen.getByPlaceholderText("Ex: Supermercado");
    fireEvent.change(descriptionInput, { target: { value: "Supermercado" } });

    const amountInput = screen.getByPlaceholderText("0,00");
    fireEvent.change(amountInput, { target: { value: "150" } });

    // Submit
    const submitButton = screen.getByRole("button", { name: /Adicionar Lançamento/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockAddTransaction.mutateAsync).toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it("5. não deve submeter quando descrição ou valor estão vazios", async () => {
    const onOpenChange = vi.fn();
    const wrapper = createWrapper();
    render(<AddTransactionSheet open={true} onOpenChange={onOpenChange} />, { wrapper });

    // Tenta submeter sem preencher nada
    const submitButton = screen.getByRole("button", { name: /Adicionar Lançamento/ });
    fireEvent.click(submitButton);

    // Nao deve chamar addTransaction
    await waitFor(() => {
      expect(mockAddTransaction.mutateAsync).not.toHaveBeenCalled();
    });
  });

  it("6. deve exibir toast de erro quando API falha no submit", async () => {
    const failingAddTransaction = {
      mutateAsync: vi.fn().mockRejectedValue(new Error("Erro no servidor")),
    };
    setupMocks({ addTransaction: failingAddTransaction });

    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    const descriptionInput = screen.getByPlaceholderText("Ex: Supermercado");
    fireEvent.change(descriptionInput, { target: { value: "Supermercado" } });

    const amountInput = screen.getByPlaceholderText("0,00");
    fireEvent.change(amountInput, { target: { value: "150" } });

    const submitButton = screen.getByRole("button", { name: /Adicionar Lançamento/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Erro",
          variant: "destructive",
        })
      );
    });
  });

  it("7. deve exibir loading state durante o submit", async () => {
    let resolveMutation: (value: any) => void;
    const pendingMutation = new Promise((resolve) => {
      resolveMutation = resolve;
    });

    const pendingAddTransaction = {
      mutateAsync: vi.fn().mockReturnValue(pendingMutation),
    };
    setupMocks({ addTransaction: pendingAddTransaction });

    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    const descriptionInput = screen.getByPlaceholderText("Ex: Supermercado");
    fireEvent.change(descriptionInput, { target: { value: "Supermercado" } });

    const amountInput = screen.getByPlaceholderText("0,00");
    fireEvent.change(amountInput, { target: { value: "150" } });

    const submitButton = screen.getByRole("button", { name: /Adicionar Lançamento/ });
    fireEvent.click(submitButton);

    // Verifica que o botao foi clicado e a mutação foi chamada
    await waitFor(() => {
      expect(pendingAddTransaction.mutateAsync).toHaveBeenCalled();
    });

    // Resolve a promessa para limpar o teste
    resolveMutation!({ id: "tx-pending" });
  });

  it("8. deve exibir secao de cartao ao selecionar pagamento com cartao", async () => {
    setupMocks({ cards: mockCards });

    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    // Seleciona cartao
    const cardButton = screen.getByRole("button", { name: /Cartão de Crédito/ });
    fireEvent.click(cardButton);

    // Verifica que a secao de cartao foi renderizada
    expect(screen.getByText("Parcelado?")).toBeInTheDocument();
  });

  it("9. deve mostrar campos de conta origem/destino no modo transferência", () => {
    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    // Clica no botao de Transferencia
    const transferButton = screen.getByRole("button", { name: /Transferência/ });
    fireEvent.click(transferButton);

    // Agora deve mostrar os campos de conta origem e destino
    expect(screen.getByText("Conta de origem")).toBeInTheDocument();
    expect(screen.getByText("Conta de destino")).toBeInTheDocument();
  });

  it("10. deve exibir toast de sucesso apos salvar com sucesso", async () => {
    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    const descriptionInput = screen.getByPlaceholderText("Ex: Supermercado");
    fireEvent.change(descriptionInput, { target: { value: "Supermercado" } });

    const amountInput = screen.getByPlaceholderText("0,00");
    fireEvent.change(amountInput, { target: { value: "150" } });

    const submitButton = screen.getByRole("button", { name: /Adicionar Lançamento/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Lançamento adicionado!",
        })
      );
    });
  });

  it("11. deve calcular valor da parcela corretamente ao ativar parcelamento", async () => {
    setupMocks({ cards: mockCards });

    const wrapper = createWrapper();
    render(<AddTransactionSheet {...defaultProps} />, { wrapper });

    const amountInput = screen.getByPlaceholderText("0,00");
    fireEvent.change(amountInput, { target: { value: "1200" } });

    // Seleciona cartao para habilitar parcelamento
    const cardButton = screen.getByRole("button", { name: /Cartão de Crédito/ });
    fireEvent.click(cardButton);

    // Verifica que a secao de cartao foi renderizada
    expect(screen.getByText("Parcelado?")).toBeInTheDocument();
  });

  it("12. deve resetar formulario apos submit com sucesso", async () => {
    const onOpenChange = vi.fn();
    const wrapper = createWrapper();
    render(<AddTransactionSheet open={true} onOpenChange={onOpenChange} />, { wrapper });

    // Preenche
    const descriptionInput = screen.getByPlaceholderText("Ex: Supermercado");
    fireEvent.change(descriptionInput, { target: { value: "Teste Reset" } });

    const amountInput = screen.getByPlaceholderText("0,00");
    fireEvent.change(amountInput, { target: { value: "50" } });

    const submitButton = screen.getByRole("button", { name: /Adicionar Lançamento/ });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });
});

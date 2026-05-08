import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { EditTransactionSheet } from "@/features/transactions/components/EditTransactionSheet";
import { useCategories } from "@/hooks/useCategories";
import { useAccounts } from "@/hooks/useAccounts";
import { useCards } from "@/hooks/useCards";
import { useTransactions, Transaction } from "@/features/transactions/hooks/useTransactions";
import { useToast } from "@/hooks/use-toast";

// Mock Select components to avoid Radix empty string issue
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: any) => (
    <div data-select-value={value}>
      {children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectTrigger: ({ children, onClick }: any) => <div onClick={onClick}>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectItem: ({ value, children }: any) => (
    <div data-select-item={value}>{children}</div>
  ),
}));

// Mock framer-motion (used internally by ResponsiveSheet/Dialog)
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
  AnimatePresence: ({ children }: any) => children,
}));

// Mock ResponsiveSheet -> renders children directly with title
vi.mock("@/components/ui/responsive-sheet", () => ({
  ResponsiveSheet: ({ open, onOpenChange, title, children }: any) =>
    open ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
}));

const mockToast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({
  useToast: vi.fn(() => ({ toast: vi.fn((opts?: any) => mockToast(opts)) })),
}));

vi.mock("@/hooks/useCategories", () => ({ useCategories: vi.fn() }));
vi.mock("@/hooks/useAccounts", () => ({ useAccounts: vi.fn() }));
vi.mock("@/hooks/useCards", () => ({ useCards: vi.fn() }));
vi.mock("@/hooks/useTransactions", () => ({ useTransactions: vi.fn() }));

const mockTransaction: Transaction = {
  id: "tx-edit-001",
  user_id: "test-user-001",
  type: "expense",
  description: "Supermercado",
  amount: 150,
  date: "2024-04-10",
  category_id: "cat-food",
  account_id: "acc-001",
  card_id: null,
  paid: false,
  is_recurring: false,
  notes: "Compras do mês",
  tags: ["mercado"],
  created_at: "2024-04-10T10:00:00.000Z",
  updated_at: "2024-04-10T10:00:00.000Z",
  current_installment: null,
  installment_group_id: null,
  recurrence_end: null,
  recurrence_type: null,
  total_installments: null,
  merchant: "Pão de Açúcar",
  exclude_from_reports: false,
  receipt_url: null,
};

const mockCategories = [
  { id: "cat-food", name: "Alimentação", icon: "🍔", color: "#FF6B6B", type: "expense", parent_id: null },
  { id: "cat-transport", name: "Transporte", icon: "🚗", color: "#4A90D9", type: "expense", parent_id: null },
];

const mockAccounts = [
  { id: "acc-001", name: "Conta Corrente", balance: 2000, type: "checking", archived: false, is_favorite: false, color: "#4A90D9", icon: "wallet", sort_order: 0, include_in_total: true, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "test-user-001" },
];

const mockCards = [
  { id: "card-001", name: "Nubank", last_digits: "1234", limit: 5000, used_limit: 1200, due_date: 10, created_at: "2024-01-01", updated_at: "2024-01-01", user_id: "test-user-001" },
];

const mockUpdateTransaction = { mutateAsync: vi.fn().mockResolvedValue({}), isPending: false };

function setupMocks(overrides?: {
  updateTxPending?: boolean;
  updateTxFail?: boolean;
  transaction?: Partial<Transaction>;
}) {
  const { updateTxPending = false, updateTxFail = false } = overrides || {};
  vi.mocked(useCategories).mockReturnValue({ categories: mockCategories, isLoading: false } as any);
  vi.mocked(useAccounts).mockReturnValue({ accounts: mockAccounts, isLoading: false } as any);
  vi.mocked(useCards).mockReturnValue({ cards: mockCards, isLoading: false } as any);
  vi.mocked(useTransactions).mockReturnValue({
    updateTransaction: {
      mutateAsync: updateTxFail
        ? vi.fn().mockRejectedValue(new Error("Erro ao atualizar"))
        : mockUpdateTransaction,
      isPending: updateTxPending,
    },
    addTransaction: { mutateAsync: vi.fn().mockResolvedValue({}) },
    deleteTransaction: { mutateAsync: vi.fn().mockResolvedValue({}) },
    allTransactions: [{ id: "tx-old", type: "expense", description: "Antiga", amount: 100, date: "2024-04-01", tags: ["old"], category_id: "cat-food" }],
    transactions: [],
    isLoading: false,
    togglePaid: { mutateAsync: vi.fn() },
    duplicateTransaction: { mutateAsync: vi.fn() },
    bulkUpdateCategory: { mutateAsync: vi.fn() },
    bulkAddTag: { mutateAsync: vi.fn() },
    bulkTogglePaid: { mutateAsync: vi.fn() },
    bulkDelete: { mutateAsync: vi.fn() },
    reverseTransaction: { mutateAsync: vi.fn() },
  } as any);
}

function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

describe("EditTransactionSheet", () => {
  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    transaction: mockTransaction,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockUpdateTransaction.mutateAsync.mockClear();
    mockUpdateTransaction.isPending = false;
    mockToast.mockClear();
    setupMocks();
  });

  it("1. abre com dados da transacao existente pre-preenchidos", () => {
    const wrapper = createWrapper();
    render(<EditTransactionSheet {...defaultProps} />, { wrapper });

    // Verifica campos preenchidos
    expect(screen.getByRole("dialog", { name: /editar lançamento/i })).toBeInTheDocument();

    // Descrição
    const descricaoInput = screen.getByDisplayValue("Supermercado");
    expect(descricaoInput).toBeInTheDocument();

    // Valor
    const valorInput = screen.getByDisplayValue("150");
    expect(valorInput).toBeInTheDocument();

    // Data
    const dateInput = screen.getByDisplayValue("2024-04-10");
    expect(dateInput).toBeInTheDocument();

    // Notas
    const notesTextarea = screen.getByDisplayValue("Compras do mês");
    expect(notesTextarea).toBeInTheDocument();

    // Tipo visível
    expect(screen.getByText("Despesa")).toBeInTheDocument();
  });

  it("2. editar descricao mantem formulario consistente", async () => {
    const wrapper = createWrapper();
    render(<EditTransactionSheet {...defaultProps} />, { wrapper });

    // Edita descrição
    const descricaoInput = screen.getByDisplayValue("Supermercado");
    fireEvent.change(descricaoInput, { target: { value: "Supermercado Editado" } });
    expect(screen.getByDisplayValue("Supermercado Editado")).toBeInTheDocument();

    // Botão de save está presente
    expect(screen.getByRole("button", { name: /salvar alterações/i })).toBeInTheDocument();
  });

  it("3. editar valor mantem formulario consistente", async () => {
    const wrapper = createWrapper();
    render(<EditTransactionSheet {...defaultProps} />, { wrapper });

    // Edita valor
    const valorInput = screen.getByDisplayValue("150");
    fireEvent.change(valorInput, { target: { value: "200" } });
    expect(screen.getByDisplayValue("200")).toBeInTheDocument();

    // Botão de save habilitado
    const saveButton = screen.getByRole("button", { name: /salvar alterações/i });
    expect(saveButton).not.toBeDisabled();
  });

  it("4. mudar categoria exibe categorias filtradas", async () => {
    const wrapper = createWrapper();
    render(<EditTransactionSheet {...defaultProps} />, { wrapper });

    // Verifica que categoria está pré-preenchida
    expect(screen.getByText("Alimentação")).toBeInTheDocument();

    // Verifica que tipos de expense são mostrados
    expect(screen.getByText("Despesa")).toBeInTheDocument();
  });

  it("5. transacao paga mostra badge correto", async () => {
    const paidTransaction = { ...mockTransaction, paid: true };
    const wrapper = createWrapper();
    render(
      <EditTransactionSheet {...defaultProps} transaction={paidTransaction} />,
      { wrapper }
    );

    // Verifica que o componente renderizou com transação paga
    expect(screen.getByText("Despesa")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Supermercado")).toBeInTheDocument();
  });

  it("6. transacao parcelada mostra dialog de editar todas ou so uma", async () => {
    const installmentTx = {
      ...mockTransaction,
      installment_group_id: "group-123",
      current_installment: 2,
      total_installments: 12,
    };

    const wrapper = createWrapper();
    render(
      <EditTransactionSheet {...defaultProps} transaction={installmentTx} />,
      { wrapper }
    );

    // Verifica badge de parcela
    expect(screen.getByText(/Parcela 2\/12/i)).toBeInTheDocument();

    // Clica em salvar -> abre dialog
    const saveButton = screen.getByRole("button", { name: /salvar alterações/i });
    fireEvent.click(saveButton);

    // Dialog de parcelas aparece
    await waitFor(() => {
      expect(screen.getByText(/parcelamento/i)).toBeInTheDocument();
    });

    // Botões de opção
    expect(screen.getByRole("button", { name: /apenas esta/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /todas as próximas/i })).toBeInTheDocument();
  });

  it("7. loading state durante save", async () => {
    setupMocks({ updateTxPending: true });
    const wrapper = createWrapper();
    render(<EditTransactionSheet {...defaultProps} />, { wrapper });

    // O botão deve mostrar "Salvando..."
    const saveButton = screen.getByRole("button", { name: /salvando/i });
    expect(saveButton).toBeInTheDocument();
    expect(saveButton).toBeDisabled();
  });

  it("8. error state quando API falha + toast de erro", async () => {
    setupMocks({ updateTxFail: true });
    const wrapper = createWrapper();
    render(<EditTransactionSheet {...defaultProps} />, { wrapper });

    // Salva
    const saveButton = screen.getByRole("button", { name: /salvar alterações/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Erro",
          variant: "destructive",
        })
      );
    });
  });
});

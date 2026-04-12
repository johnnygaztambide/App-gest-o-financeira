import React, { createContext, useContext, useState, useMemo } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { useCards } from '@/hooks/useCards';
import { useBudgets } from '@/hooks/useBudgets';
import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { useDashboardSummary } from '@/hooks/useDashboard';

interface FinanceContextType {
  currentMonth: Date;
  setCurrentMonth: (date: Date) => void;

  // Calculated global state
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  pendingCount: number;
  budgetHealth: 'ok' | 'warning' | 'over';

  // Card calculations
  totalCreditUsed: number;
  totalCreditLimit: number;

  // Helper: get calculated balance for a specific account
  getAccountBalance: (accountId: string) => number;

  // Helper: get card invoice for current month
  getCardInvoice: (cardId: string) => number;

  // Budget alerts
  budgetAlerts: { categoryName: string; spent: number; limit: number; percentage: number }[];
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
};

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const { accounts } = useAccounts();
  // We still need transactions for budgets calculations dynamically if not backed by an RPC yet,
  // but we won't use it for total balances to save performance.
  const { transactions } = useTransactions(currentMonth);
  const { cards } = useCards();
  const { budgets } = useBudgets(currentMonth);
  const { categories } = useCategories();
  
  // Usar o novo backend hook! (Onisciente)
  const { data: dashboardData } = useDashboardSummary(currentMonth);

  const txList = transactions ?? [];

  // Calula o saldo baseado na Trigger (o balance real no DB é atualizado pelo Backend)
  const getAccountBalance = (accountId: string): number => {
    const account = accounts.find(a => a.id === accountId);
    return Number(account?.balance ?? 0);
  };

  // Calcula fatura baseado na Trigger (used_limit gravado no card pelo DB)
  const getCardInvoice = (cardId: string): number => {
    const card = cards.find(c => c.id === cardId);
    return Number((card as any)?.used_limit ?? 0);
  };

  const computed = useMemo(() => {
    // Total balance: pega do backend Summary se disponível, senão soma o nativo das contas
    const totalBalance = dashboardData?.total_balance ?? accounts.filter(a => !a.archived && a.include_in_total).reduce((sum, a) => sum + Number(a.balance ?? 0), 0);

    const monthlyIncome = dashboardData?.income_paid ?? 0;
    const monthlyExpense = dashboardData?.expense_paid ?? 0;
    const pendingCount = dashboardData?.pending_count ?? 0;

    // Credit card totals baseados no DB
    const totalCreditLimit = cards.reduce((sum, c) => sum + Number((c as any).credit_limit ?? 0), 0);
    const totalCreditUsed = cards.reduce((sum, c) => sum + Number((c as any).used_limit ?? 0), 0);

    // Budget alerts: compute % spent for each budget
    const budgetAlerts: { categoryName: string; spent: number; limit: number; percentage: number }[] = [];
    for (const budget of budgets) {
      const catId = (budget as any).category_id;
      const cat = categories.find((c: any) => c.id === catId);
      const spent = txList
        .filter((t: any) => t.category_id === catId && t.type === 'expense' && t.paid)
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);
      const limit = Number((budget as any).planned_amount ?? 0);
      const percentage = limit > 0 ? (spent / limit) * 100 : 0;

      if (percentage >= 80) {
        budgetAlerts.push({
          categoryName: cat?.name ?? 'Sem categoria',
          spent,
          limit,
          percentage: Math.round(percentage),
        });
      }
    }

    // Overall budget health
    let budgetHealth: 'ok' | 'warning' | 'over' = 'ok';
    if (budgetAlerts.some(a => a.percentage >= 100)) budgetHealth = 'over';
    else if (budgetAlerts.some(a => a.percentage >= 80)) budgetHealth = 'warning';

    return {
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      pendingCount,
      totalCreditUsed,
      totalCreditLimit,
      budgetAlerts,
      budgetHealth,
    };
  }, [accounts, cards, budgets, categories, dashboardData, txList]);

  return (
    <FinanceContext.Provider
      value={{
        currentMonth,
        setCurrentMonth,
        getAccountBalance,
        getCardInvoice,
        ...computed,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

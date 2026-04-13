import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAccounts } from '@/hooks/useAccounts';
import { useCards } from '@/hooks/useCards';
import { useBudgets } from '@/hooks/useBudgets';
import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { useDashboardSummary } from '@/hooks/useDashboard';

interface FinanceContextType {
  currentMonth: Date;
  setCurrentMonth: (date: Date) => void;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  pendingCount: number;
  budgetHealth: 'ok' | 'warning' | 'over';
  totalCreditUsed: number;
  totalCreditLimit: number;
  getAccountBalance: (accountId: string) => number;
  getCardInvoice: (cardId: string) => number;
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
  const { user } = useAuth();

  const { accounts } = useAccounts();
  const { transactions } = useTransactions(currentMonth);
  const { cards } = useCards();
  const { budgets } = useBudgets(currentMonth);
  const { categories } = useCategories();

  const { data: dashboardData } = useDashboardSummary(currentMonth);

  const txList = transactions ?? [];

  const getAccountBalance = (accountId: string): number => {
    const account = accounts.find(a => a.id === accountId);
    return Number(account?.balance ?? 0);
  };

  const getCardInvoice = (cardId: string): number => {
    const card = cards.find(c => c.id === cardId);
    return Number((card as any)?.used_limit ?? 0);
  };

  const computed = useMemo(() => {
    const totalBalance = dashboardData?.total_balance ?? accounts.filter(a => !a.archived && a.include_in_total).reduce((sum, a) => sum + Number(a.balance ?? 0), 0);
    const monthlyIncome = dashboardData?.income_paid ?? 0;
    const monthlyExpense = dashboardData?.expense_paid ?? 0;
    const pendingCount = dashboardData?.pending_count ?? 0;

    const totalCreditLimit = cards.reduce((sum, c) => sum + Number((c as any).credit_limit ?? 0), 0);
    const totalCreditUsed = cards.reduce((sum, c) => sum + Number((c as any).used_limit ?? 0), 0);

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

    let budgetHealth: 'ok' | 'warning' | 'over' = 'ok';
    if (budgetAlerts.some(a => a.percentage >= 100)) budgetHealth = 'over';
    else if (budgetAlerts.some(a => a.percentage >= 80)) budgetHealth = 'warning';

    return {
      totalBalance, monthlyIncome, monthlyExpense, pendingCount,
      totalCreditUsed, totalCreditLimit, budgetAlerts, budgetHealth,
    };
  }, [accounts, cards, budgets, categories, dashboardData, txList]);

  // Executar automções periodicamente (resiliente)
  useEffect(() => {
    if (!user?.id) return;

    const runAutomations = async () => {
      try {
        const { executeAutomations } = await import('@/lib/automationEngine');
        await executeAutomations(user.id);
      } catch (err) {
        console.error('[FinanceContext] Erro ao executar automções:', err);
      }
    };

    runAutomations();
    const interval = setInterval(runAutomations, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user?.id]);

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

import { useTransactions } from '@/hooks/useTransactions';
import { useGoals } from '@/hooks/useGoals';
import { useProfile } from '@/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { MonthSelector } from '@/components/MonthSelector';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, ArrowDown, Target, Wallet, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { useState } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const SpendingPlanPage = () => {
  const { currentMonth } = useFinance();
  const { transactions, isLoading, togglePaid } = useTransactions(currentMonth);
  const { goals } = useGoals();
  const { profile } = useProfile();
  const showValues = !(profile?.hide_values);

  const [incomeOpen, setIncomeOpen] = useState(true);
  const [billsOpen, setBillsOpen] = useState(true);
  const [goalsOpen, setGoalsOpen] = useState(true);

  // Projected income: recurring income transactions
  const incomeTxs = transactions.filter((t: any) => t.type === 'income');
  const projectedIncome = incomeTxs.reduce((s: number, t: any) => s + Number(t.amount), 0);

  // Fixed bills: recurring expense transactions
  const expenseTxs = transactions.filter((t: any) => t.type === 'expense');
  const recurringBills = expenseTxs.filter((t: any) => t.is_recurring);
  const nonRecurringExpenses = expenseTxs.filter((t: any) => !t.is_recurring);
  const totalBills = recurringBills.reduce((s: number, t: any) => s + Number(t.amount), 0);
  const totalOtherExpenses = nonRecurringExpenses.reduce((s: number, t: any) => s + Number(t.amount), 0);

  // Goals savings target this month
  const activeGoals = goals.filter((g: any) => {
    const remaining = Number(g.target_amount) - Number(g.current_amount);
    return remaining > 0;
  });
  const totalGoalsSavings = activeGoals.reduce((s: number, g: any) => {
    const remaining = Number(g.target_amount) - Number(g.current_amount);
    if (!g.deadline) return s;
    const deadline = new Date(g.deadline);
    const now = new Date();
    const monthsLeft = Math.max(1, (deadline.getFullYear() - now.getFullYear()) * 12 + (deadline.getMonth() - now.getMonth()));
    return s + (remaining / monthsLeft);
  }, 0);

  // Available to spend
  const availableToSpend = projectedIncome - totalBills - totalGoalsSavings - totalOtherExpenses;

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Plano de Gastos</h1>
        <p className="text-sm text-muted-foreground mt-1">Saiba quanto você pode gastar este mês</p>
      </div>

      <div className="bg-card rounded-xl border p-3 mb-6">
        <MonthSelector />
      </div>

      {/* Available to Spend - Hero Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-primary rounded-2xl p-6 text-primary-foreground mb-6"
      >
        <div className="flex items-center gap-2 mb-2">
          <Wallet className="w-5 h-5" />
          <span className="text-sm font-medium opacity-80">Disponível para gastar</span>
        </div>
        <p className="text-3xl font-bold">{showValues ? formatCurrency(Math.max(0, availableToSpend)) : '••••••'}</p>
        {availableToSpend < 0 && (
          <p className="text-sm mt-2 opacity-80">⚠️ Atenção: suas despesas excedem sua renda em {formatCurrency(Math.abs(availableToSpend))}</p>
        )}
      </motion.div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Renda', value: projectedIncome, icon: DollarSign, color: 'text-income' },
          { label: 'Contas Fixas', value: totalBills, icon: ArrowDown, color: 'text-expense' },
          { label: 'Outros Gastos', value: totalOtherExpenses, icon: ArrowDown, color: 'text-expense' },
          { label: 'Metas', value: totalGoalsSavings, icon: Target, color: 'text-primary' },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-card rounded-xl border p-4"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <item.icon className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </div>
            <p className={`font-bold text-lg ${item.color}`}>{showValues ? formatCurrency(item.value) : '••••••'}</p>
          </motion.div>
        ))}
      </div>

      {/* Income Section */}
      <Collapsible open={incomeOpen} onOpenChange={setIncomeOpen} className="mb-4">
        <CollapsibleTrigger className="w-full bg-card rounded-xl border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-income" />
            <span className="font-semibold text-sm">Receitas Esperadas</span>
            <span className="text-xs text-muted-foreground">({incomeTxs.length})</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-bold text-income text-sm">{showValues ? formatCurrency(projectedIncome) : '••••'}</span>
            {incomeOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-2">
          {incomeTxs.map((tx: any) => (
            <div key={tx.id} className="bg-card rounded-xl border p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => togglePaid.mutateAsync({ id: tx.id, paid: !tx.paid })}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                    tx.paid ? 'bg-income/20 border-income/30' : 'border-border'
                  }`}
                >
                  {tx.paid && <Check className="w-3.5 h-3.5 text-income" />}
                </button>
                <div>
                  <p className="text-sm font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString('pt-BR')}</p>
                </div>
              </div>
              <span className="font-semibold text-sm text-income">{showValues ? formatCurrency(Number(tx.amount)) : '••••'}</span>
            </div>
          ))}
        </CollapsibleContent>
      </Collapsible>

      {/* Bills Section */}
      <Collapsible open={billsOpen} onOpenChange={setBillsOpen} className="mb-4">
        <CollapsibleTrigger className="w-full bg-card rounded-xl border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowDown className="w-4 h-4 text-expense" />
            <span className="font-semibold text-sm">Contas Fixas & Recorrentes</span>
            <span className="text-xs text-muted-foreground">({recurringBills.length})</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-bold text-expense text-sm">{showValues ? formatCurrency(totalBills) : '••••'}</span>
            {billsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-2">
          {recurringBills.map((tx: any) => (
            <div key={tx.id} className="bg-card rounded-xl border p-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => togglePaid.mutateAsync({ id: tx.id, paid: !tx.paid })}
                  className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                    tx.paid ? 'bg-income/20 border-income/30' : 'border-border'
                  }`}
                >
                  {tx.paid && <Check className="w-3.5 h-3.5 text-income" />}
                </button>
                <div>
                  <p className="text-sm font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(tx.date).toLocaleDateString('pt-BR')}
                    {tx.recurrence_type && <span> · 🔄 {tx.recurrence_type === 'monthly' ? 'Mensal' : tx.recurrence_type === 'weekly' ? 'Semanal' : 'Anual'}</span>}
                  </p>
                </div>
              </div>
              <span className="font-semibold text-sm text-expense">{showValues ? formatCurrency(Number(tx.amount)) : '••••'}</span>
            </div>
          ))}
          {recurringBills.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhuma conta fixa neste mês</p>
          )}
        </CollapsibleContent>
      </Collapsible>

      {/* Goals Section */}
      <Collapsible open={goalsOpen} onOpenChange={setGoalsOpen}>
        <CollapsibleTrigger className="w-full bg-card rounded-xl border p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            <span className="font-semibold text-sm">Economia para Metas</span>
            <span className="text-xs text-muted-foreground">({activeGoals.length})</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-bold text-primary text-sm">{showValues ? formatCurrency(totalGoalsSavings) : '••••'}</span>
            {goalsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-2 space-y-2">
          {activeGoals.map((g: any) => {
            const remaining = Number(g.target_amount) - Number(g.current_amount);
            const pct = Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100);
            let monthlyNeeded = 0;
            if (g.deadline) {
              const deadline = new Date(g.deadline);
              const now = new Date();
              const monthsLeft = Math.max(1, (deadline.getFullYear() - now.getFullYear()) * 12 + (deadline.getMonth() - now.getMonth()));
              monthlyNeeded = remaining / monthsLeft;
            }
            return (
              <div key={g.id} className="bg-card rounded-xl border p-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">{g.icon} {g.name}</p>
                  <span className="text-xs text-muted-foreground">{pct.toFixed(0)}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: g.color }} />
                </div>
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>{showValues ? `${formatCurrency(Number(g.current_amount))} / ${formatCurrency(Number(g.target_amount))}` : '••••'}</span>
                  {monthlyNeeded > 0 && <span>{showValues ? `~${formatCurrency(monthlyNeeded)}/mês` : '••••'}</span>}
                </div>
              </div>
            );
          })}
          {activeGoals.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhuma meta ativa</p>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default SpendingPlanPage;

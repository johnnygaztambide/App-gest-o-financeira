import { useMemo } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { useTransactions } from '@/hooks/useTransactions';
import { useBudgets } from '@/hooks/useBudgets';
import { useCards } from '@/hooks/useCards';
import { useGoals } from '@/hooks/useGoals';
import { useFinance } from '@/contexts/FinanceContext';
import { motion } from 'framer-motion';

const ScoreGauge = ({ score, size = 140 }: { score: number; size?: number }) => {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;

  const color = score >= 80 ? '#10B981' : score >= 60 ? '#3B82F6' : score >= 40 ? '#F59E0B' : '#EF4444';
  const label = score >= 80 ? 'Excelente' : score >= 60 ? 'Bom' : score >= 40 ? 'Regular' : 'Precisa melhorar';

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--border))" strokeWidth={stroke} />
          <motion.circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circ}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold">{Math.round(score)}</span>
          <span className="text-[10px] text-muted-foreground">/100</span>
        </div>
      </div>
      <span className="mt-2 text-xs font-semibold" style={{ color }}>{label}</span>
    </div>
  );
};

export const FinancialHealthScore = () => {
  const { currentMonth } = useFinance();
  const { accounts } = useAccounts();
  const { transactions, allTransactions } = useTransactions(currentMonth);
  const { budgets } = useBudgets(currentMonth);
  const { cards } = useCards();
  const { goals } = useGoals();

  const score = useMemo(() => {
    let s = 0;

    // 1. Savings rate (25 pts)
    const income = transactions.filter((t: any) => t.type === 'income').reduce((a: number, t: any) => a + Number(t.amount), 0);
    const expense = transactions.filter((t: any) => t.type === 'expense').reduce((a: number, t: any) => a + Number(t.amount), 0);
    if (income > 0) {
      const savingsRate = (income - expense) / income;
      s += Math.min(25, Math.max(0, savingsRate * 100));
    }

    // 2. Budgets within limit (20 pts)
    if (budgets.length > 0) {
      const withinLimit = budgets.filter((b: any) => {
        const spent = transactions.filter((t: any) => t.type === 'expense' && t.category_id === b.category_id)
          .reduce((a: number, t: any) => a + Number(t.amount), 0);
        return spent <= Number(b.planned_amount);
      }).length;
      s += (withinLimit / budgets.length) * 20;
    } else {
      s += 10; // neutral if no budgets
    }

    // 3. Emergency fund (20 pts)
    const totalBalance = accounts.filter(a => a.include_in_total && !a.archived).reduce((a, acc) => a + Number(acc.balance), 0);
    // Avg monthly expense from last 3 months
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const recentExpenses = allTransactions.filter((t: any) => t.type === 'expense' && new Date(t.date) >= threeMonthsAgo);
    const avgMonthlyExpense = recentExpenses.length > 0 ? recentExpenses.reduce((a: number, t: any) => a + Number(t.amount), 0) / 3 : 1;
    if (avgMonthlyExpense > 0) {
      const emergencyMonths = totalBalance / avgMonthlyExpense;
      s += Math.min(20, (emergencyMonths / 3) * 20);
    }

    // 4. Card usage (15 pts)
    const totalLimit = cards.reduce((a, c) => a + Number(c.card_limit), 0);
    const totalUsed = cards.reduce((a, c) => a + Number(c.used_limit), 0);
    if (totalLimit > 0) {
      s += (1 - totalUsed / totalLimit) * 15;
    } else {
      s += 15; // no cards = no debt
    }

    // 5. Goals progress (10 pts)
    if (goals.length > 0) {
      const avgProgress = goals.reduce((a, g) => a + Math.min(1, g.current_amount / (g.target_amount || 1)), 0) / goals.length;
      s += avgProgress * 10;
    }

    // 6. Paid on time (10 pts)
    if (transactions.length > 0) {
      const paid = transactions.filter((t: any) => t.paid).length;
      s += (paid / transactions.length) * 10;
    }

    return Math.max(0, Math.min(100, s));
  }, [transactions, allTransactions, budgets, accounts, cards, goals]);

  const tips = useMemo(() => {
    const t: string[] = [];
    const income = transactions.filter((t: any) => t.type === 'income').reduce((a: number, t: any) => a + Number(t.amount), 0);
    const expense = transactions.filter((t: any) => t.type === 'expense').reduce((a: number, t: any) => a + Number(t.amount), 0);
    if (income > 0 && (income - expense) / income < 0.1) t.push('Tente poupar pelo menos 10% da sua renda.');
    const overBudget = budgets.filter((b: any) => {
      const spent = transactions.filter((tx: any) => tx.type === 'expense' && tx.category_id === b.category_id)
        .reduce((a: number, tx: any) => a + Number(tx.amount), 0);
      return spent > Number(b.planned_amount);
    });
    if (overBudget.length > 0) t.push(`${overBudget.length} orçamento(s) estourado(s) este mês.`);
    const pending = transactions.filter((tx: any) => !tx.paid).length;
    if (pending > 3) t.push(`Você tem ${pending} transações pendentes.`);
    return t;
  }, [transactions, budgets]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.12 }}
      className="bg-card rounded-2xl p-5 border border-border"
    >
      <h3 className="font-bold text-sm mb-4">Saúde Financeira</h3>
      <div className="flex items-start gap-5">
        <ScoreGauge score={score} size={120} />
        <div className="flex-1 space-y-2">
          {tips.length > 0 ? tips.map((tip, i) => (
            <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
              <span className="text-warning mt-0.5">•</span> {tip}
            </p>
          )) : (
            <p className="text-xs text-muted-foreground">Suas finanças estão em boa forma! Continue assim.</p>
          )}
        </div>
      </div>
    </motion.div>
  );
};

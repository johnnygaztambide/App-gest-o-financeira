import { useMemo } from 'react';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useFinance } from '@/contexts/FinanceContext';
import { useMoneyFlow } from '@/features/dashboard/hooks/useDashboard';
import { motion } from 'framer-motion';

const ScoreGauge = ({ score, size = 140 }: { score: number; size?: number }) => {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;

  const color = score >= 80 ? '#00FF7F' : score >= 60 ? '#3B82F6' : score >= 40 ? '#F59E0B' : '#EF4444';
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
  const { currentMonth, totalBalance, monthlyIncome, monthlyExpense, totalCreditLimit, totalCreditUsed, budgetAlerts, pendingCount } = useFinance();
  const { goals } = useGoals();
  const { data: flowData } = useMoneyFlow(currentMonth);

  const score = useMemo(() => {
    let s = 0;

    // 1. Savings rate (25 pts)
    const income = monthlyIncome;
    const expense = monthlyExpense;
    if (income > 0) {
      const savingsRate = (income - expense) / income;
      s += Math.min(25, Math.max(0, savingsRate * 100));
    }

    // 2. Budgets within limit (20 pts)
    if (budgetAlerts && budgetAlerts.length > 0) {
      const overLimits = budgetAlerts.filter(b => b.percentage > 100).length;
      // Deduct points based on how many budgets are over limit. 
      // This is a simplified metric using context.
      s += Math.max(0, 20 - (overLimits * 5));
    } else {
      s += 20; // 20 pts se não estourar nada
    }

    // 3. Emergency fund (20 pts)
    // Avg monthly expense from last 3 months using flowData
    let avgMonthlyExpense = 1;
    if (flowData && flowData.length >= 3) {
      const recent = flowData.slice(-3); // Last 3 months
      const totalRecentExp = recent.reduce((sum, item) => sum + item.expense, 0);
      avgMonthlyExpense = totalRecentExp / 3;
    } else if (flowData && flowData.length > 0) {
      const totalRecentExp = flowData.reduce((sum, item) => sum + item.expense, 0);
      avgMonthlyExpense = totalRecentExp / flowData.length;
    }

    if (avgMonthlyExpense > 0) {
      const emergencyMonths = totalBalance / avgMonthlyExpense;
      s += Math.min(20, (emergencyMonths / 3) * 20);
    }

    // 4. Card usage (15 pts)
    if (totalCreditLimit > 0) {
      s += (1 - totalCreditUsed / totalCreditLimit) * 15;
    } else {
      s += 15; // no cards = no debt
    }

    // 5. Goals progress (10 pts)
    if (goals.length > 0) {
      const avgProgress = goals.reduce((a, g) => a + Math.min(1, g.current_amount / (g.target_amount || 1)), 0) / goals.length;
      s += avgProgress * 10;
    } else {
      s += 5; // neutral if no goals
    }

    // 6. Paid on time (10 pts)
    // Simplification for backend approach: fewer pending counts is better
    if (pendingCount === 0) {
      s += 10;
    } else if (pendingCount < 3) {
      s += 5;
    }

    return Math.max(0, Math.min(100, s));
  }, [monthlyIncome, monthlyExpense, budgetAlerts, totalBalance, flowData, totalCreditLimit, totalCreditUsed, goals, pendingCount]);

  const tips = useMemo(() => {
    const t: string[] = [];
    if (monthlyIncome > 0 && (monthlyIncome - monthlyExpense) / monthlyIncome < 0.1) {
      t.push('Tente poupar pelo menos 10% da sua renda.');
    }
    
    if (budgetAlerts) {
      const overBudget = budgetAlerts.filter(b => b.percentage > 100);
      if (overBudget.length > 0) t.push(`${overBudget.length} orçamento(s) estourado(s) este mês.`);
    }

    if (pendingCount > 3) {
      t.push(`Você tem ${pendingCount} transações pendentes.`);
    }

    return t;
  }, [monthlyIncome, monthlyExpense, budgetAlerts, pendingCount]);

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

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, X, Sparkles } from 'lucide-react';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useCategories } from '@/shared/hooks/useCategories';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useNavigate } from 'react-router-dom';

const STEPS = [
  { key: 'account', label: 'Criar uma conta bancária', path: '/accounts' },
  { key: 'category', label: 'Criar categorias', path: '/settings' },
  { key: 'transaction', label: 'Lançar primeira transação', path: '/transactions' },
  { key: 'budget', label: 'Definir um orçamento', path: '/budgets' },
  { key: 'goal', label: 'Criar uma meta', path: '/goals' },
];

export const OnboardingChecklist = () => {
  const { accounts } = useAccounts();
  const { categories } = useCategories();
  const { transactions } = useTransactions();
  const { budgets } = useBudgets(new Date());
  const { goals } = useGoals();
  const navigate = useNavigate();

  const [dismissed, setDismissed] = useState(() => localStorage.getItem('onboarding_dismissed') === 'true');
  const [showConfetti, setShowConfetti] = useState(false);

  const completed: Record<string, boolean> = {
    account: accounts.length > 0,
    category: categories.length > 0,
    transaction: transactions.length > 0,
    budget: budgets.length > 0,
    goal: goals.length > 0,
  };

  const completedCount = Object.values(completed).filter(Boolean).length;
  const allDone = completedCount === STEPS.length;

  useEffect(() => {
    if (allDone && !dismissed) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [allDone]);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem('onboarding_dismissed', 'true');
  };

  if (dismissed || allDone) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-2xl p-5 relative overflow-hidden"
    >
      {showConfetti && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Sparkles className="w-12 h-12 text-warning animate-bounce" />
        </div>
      )}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h3 className="font-display font-semibold text-sm">Primeiros Passos</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{completedCount}/{STEPS.length}</span>
          <button onClick={handleDismiss} className="p-1 rounded-lg hover:bg-secondary">
            <X className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden mb-4">
        <motion.div
          className="h-full gradient-primary rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${(completedCount / STEPS.length) * 100}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      <div className="space-y-2">
        {STEPS.map(step => (
          <button
            key={step.key}
            onClick={() => !completed[step.key] && navigate(step.path)}
            className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
              completed[step.key] ? 'bg-income/5' : 'bg-secondary hover:bg-secondary/80 cursor-pointer'
            }`}
          >
            {completed[step.key] ? (
              <CheckCircle2 className="w-4 h-4 text-income shrink-0" />
            ) : (
              <Circle className="w-4 h-4 text-muted-foreground shrink-0" />
            )}
            <span className={`text-sm ${completed[step.key] ? 'line-through text-muted-foreground' : 'font-medium'}`}>
              {step.label}
            </span>
          </button>
        ))}
      </div>
    </motion.div>
  );
};

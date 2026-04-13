import { useTransactions } from '@/hooks/useTransactions';
import { useProfile } from '@/hooks/useProfile';
import { motion } from 'framer-motion';
import { RefreshCw, Pause, Play, ArrowUpCircle, ArrowDownCircle, AlertTriangle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useMemo } from 'react';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const RecurringPage = () => {
  const { allTransactions, isLoading, isError, refetch, updateTransaction } = useTransactions();
  const { profile } = useProfile();
  const { toast } = useToast();
  const showValues = !(profile?.hide_values);

  const recurring = useMemo(() => {
    // Get unique recurring transactions (first occurrence per description+type)
    const seen = new Map<string, any>();
    allTransactions
      .filter((t: any) => t.is_recurring)
      .forEach((t: any) => {
        const key = `${t.description}_${t.type}_${t.recurrence_type}`;
        if (!seen.has(key) || new Date(t.date) < new Date(seen.get(key).date)) {
          seen.set(key, t);
        }
      });
    return Array.from(seen.values());
  }, [allTransactions]);

  const incomeRecurring = recurring.filter(t => t.type === 'income');
  const expenseRecurring = recurring.filter(t => t.type === 'expense');

  const totalIncome = incomeRecurring.reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = expenseRecurring.reduce((s, t) => s + Number(t.amount), 0);

  const handleToggle = async (tx: any) => {
    try {
      await updateTransaction.mutateAsync({ id: tx.id, is_recurring: !tx.is_recurring });
      toast({ title: tx.is_recurring ? 'Recorrência pausada' : 'Recorrência reativada' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const recurrenceLabel = (type: string | null) => {
    if (type === 'weekly') return 'Semanal';
    if (type === 'yearly') return 'Anual';
    return 'Mensal';
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar as transações recorrentes.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => refetch()} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  const RecurringCard = ({ tx, index }: { tx: any; index: number }) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
      className="flex items-center justify-between p-4 bg-card rounded-xl border"
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-lg">{tx.category?.icon || '📦'}</span>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{tx.description}</p>
          <p className="text-[10px] text-muted-foreground">
            {recurrenceLabel(tx.recurrence_type)} • {tx.category?.name || 'Sem categoria'}
            {tx.recurrence_end && ` • Até ${new Date(tx.recurrence_end).toLocaleDateString('pt-BR')}`}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className={`text-sm font-semibold ${tx.type === 'income' ? 'text-income' : 'text-expense'}`}>
          {tx.type === 'income' ? '+' : '-'}{showValues ? formatCurrency(Number(tx.amount)) : '••••'}
        </span>
        <button
          onClick={() => handleToggle(tx)}
          className={`p-1.5 rounded-lg transition-colors ${tx.is_recurring ? 'hover:bg-warning/10 text-muted-foreground' : 'hover:bg-income/10 text-muted-foreground'}`}
          title={tx.is_recurring ? 'Pausar' : 'Reativar'}
        >
          {tx.is_recurring ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
      </div>
    </motion.div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-1">
        <RefreshCw className="w-6 h-6 text-primary" />
        <h1 className="font-display text-2xl font-bold">Recorrências</h1>
      </div>
      <p className="text-sm text-muted-foreground mb-6">Gerencie suas receitas e despesas recorrentes</p>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-card rounded-xl border p-4 text-center transition-shadow hover:shadow-md">
          <p className="text-xs text-muted-foreground">Receitas Fixas</p>
          <p className="font-bold text-income">{showValues ? formatCurrency(totalIncome) : '••••'}</p>
        </div>
        <div className="bg-card rounded-xl border p-4 text-center transition-shadow hover:shadow-md">
          <p className="text-xs text-muted-foreground">Despesas Fixas</p>
          <p className="font-bold text-expense">{showValues ? formatCurrency(totalExpense) : '••••'}</p>
        </div>
        <div className="bg-card rounded-xl border p-4 text-center transition-shadow hover:shadow-md">
          <p className="text-xs text-muted-foreground">Saldo Fixo</p>
          <p className={`font-bold ${totalIncome - totalExpense >= 0 ? 'text-income' : 'text-expense'}`}>
            {showValues ? formatCurrency(totalIncome - totalExpense) : '••••'}
          </p>
        </div>
      </div>

      {/* Income */}
      {incomeRecurring.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <ArrowUpCircle className="w-4 h-4 text-income" />
            <h2 className="font-semibold text-sm">Receitas Recorrentes ({incomeRecurring.length})</h2>
          </div>
          <div className="space-y-2">
            {incomeRecurring.map((tx, i) => <RecurringCard key={tx.id} tx={tx} index={i} />)}
          </div>
        </div>
      )}

      {/* Expense */}
      {expenseRecurring.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <ArrowDownCircle className="w-4 h-4 text-expense" />
            <h2 className="font-semibold text-sm">Despesas Recorrentes ({expenseRecurring.length})</h2>
          </div>
          <div className="space-y-2">
            {expenseRecurring.map((tx, i) => <RecurringCard key={tx.id} tx={tx} index={i} />)}
          </div>
        </div>
      )}

      {recurring.length === 0 && (
        <div className="text-center py-16">
          <RefreshCw className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
          <p className="text-muted-foreground">Nenhuma transação recorrente encontrada.</p>
          <p className="text-xs text-muted-foreground mt-1">Crie uma transação com a opção "Repetir" ativada.</p>
        </div>
      )}
    </motion.div>
  );
};

export default RecurringPage;

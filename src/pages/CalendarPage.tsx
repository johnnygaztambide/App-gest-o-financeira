import { useState, useMemo } from 'react';
import { useTransactions } from '@/hooks/useTransactions';
import { useFinance } from '@/contexts/FinanceContext';
import { useProfile } from '@/hooks/useProfile';
import { Calendar, ChevronLeft, ChevronRight, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

type StatusFilter = 'all' | 'paid' | 'pending';

const CalendarPage = () => {
  const { currentMonth, setCurrentMonth } = useFinance();
  const { transactions, isLoading: transactionsLoading, isError: txError, refetch: txRefetch } = useTransactions(currentMonth);
  const { profile, isLoading: profileLoading, isError: profileError, refetch: profileRefetch } = useProfile();
  const showValues = !(profile?.hide_values);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const isLoading = transactionsLoading || profileLoading;

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 max-w-[1200px] mx-auto">
        <div className="space-y-6">
          {/* Header skeleton */}
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-10 w-40 rounded-xl" />
              <Skeleton className="h-9 w-9 rounded-xl" />
            </div>
          </div>

          {/* Filter pills skeleton */}
          <div className="flex gap-2">
            <Skeleton className="h-7 w-16 rounded-xl" />
            <Skeleton className="h-7 w-14 rounded-xl" />
            <Skeleton className="h-7 w-20 rounded-xl" />
          </div>

          {/* Summary cards skeleton */}
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>

          {/* Calendar grid skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-card rounded-2xl p-5 border border-border">
              <Skeleton className="h-6 w-full mb-2" />
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: 35 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square rounded-xl" />
                ))}
              </div>
            </div>
            {/* Day detail panel skeleton */}
            <Skeleton className="h-[400px] rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (txError || profileError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar o calendário financeiro.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => { txRefetch(); profileRefetch(); }} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const today = new Date();
  const isToday = (day: number) => today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;

  const isFutureDay = (day: number) => {
    const d = new Date(year, month, day);
    return d > today;
  };

  // Filter transactions by status
  const filteredTxs = useMemo(() => {
    if (statusFilter === 'all') return transactions;
    if (statusFilter === 'paid') return transactions.filter((t: any) => t.paid);
    return transactions.filter((t: any) => !t.paid);
  }, [transactions, statusFilter]);

  // Group transactions by day
  const txByDay = useMemo(() => {
    const map: Record<number, { income: number; expense: number; pending: number; txs: any[] }> = {};
    filteredTxs.forEach((tx: any) => {
      const d = new Date(tx.date).getDate();
      if (!map[d]) map[d] = { income: 0, expense: 0, pending: 0, txs: [] };
      if (tx.type === 'income') map[d].income += Number(tx.amount);
      else if (tx.type === 'expense') map[d].expense += Number(tx.amount);
      if (!tx.paid) map[d].pending++;
      map[d].txs.push(tx);
    });
    return map;
  }, [filteredTxs]);

  const goMonth = (offset: number) => setCurrentMonth(new Date(year, month + offset, 1));
  const monthLabel = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  // Calendar grid
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedTxs = selectedDay ? txByDay[selectedDay]?.txs || [] : [];

  // Summary (from unfiltered transactions)
  const totalIncome = transactions.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const totalExpense = transactions.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const totalPending = transactions.filter((t: any) => !t.paid).length;
  const monthBalance = totalIncome - totalExpense;

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Calendário Financeiro</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Visualize suas transações por dia</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="rounded-xl h-9 w-9" onClick={() => goMonth(-1)}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="bg-card rounded-xl border px-3 py-1.5 text-sm font-medium capitalize min-w-[160px] text-center">
            {monthLabel}
          </div>
          <Button variant="outline" size="icon" className="rounded-xl h-9 w-9" onClick={() => goMonth(1)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Status filter pills */}
      <div className="flex gap-2 mb-4">
        {([
          { key: 'all' as const, label: 'Todas' },
          { key: 'paid' as const, label: 'Pagas' },
          { key: 'pending' as const, label: 'Pendentes' },
        ]).map(f => (
          <button
            key={f.key}
            onClick={() => setStatusFilter(f.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
              statusFilter === f.key
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'border-border text-muted-foreground hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground font-medium">Receitas</p>
          <p className="text-lg font-bold text-emerald-600 mt-1">{showValues ? formatCurrency(totalIncome) : '••••'}</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground font-medium">Despesas</p>
          <p className="text-lg font-bold text-foreground mt-1">{showValues ? formatCurrency(totalExpense) : '••••'}</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground font-medium">Saldo</p>
          <p className={`text-lg font-bold mt-1 ${monthBalance >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
            {showValues ? formatCurrency(monthBalance) : '••••'}
          </p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground font-medium">Pendentes</p>
          <p className="text-lg font-bold text-warning mt-1">{totalPending}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar grid */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="lg:col-span-2 bg-card rounded-2xl p-5 border border-border">
          <div className="grid grid-cols-7 gap-1 mb-2">
            {WEEKDAYS.map(wd => (
              <div key={wd} className="text-center text-[10px] font-semibold text-muted-foreground uppercase tracking-wider py-1">
                {wd}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (day === null) return <div key={i} className="aspect-square" />;
              const info = txByDay[day];
              const hasIncome = info && info.income > 0;
              const hasExpense = info && info.expense > 0;
              const hasPending = info && info.pending > 0;
              const isSelected = selectedDay === day;
              const isFuturePending = isFutureDay(day) && hasPending;

              return (
                <button
                  key={i}
                  onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all text-sm
                    ${isSelected ? 'ring-2 ring-primary bg-primary/10' : 'hover:bg-muted/50'}
                    ${isToday(day) ? 'font-bold' : ''}
                    ${isFuturePending ? 'opacity-50 border border-dashed border-warning/50' : ''}
                  `}
                >
                  <span className={isToday(day) ? 'bg-foreground text-background rounded-full w-6 h-6 flex items-center justify-center text-xs' : ''}>
                    {day}
                  </span>
                  {info && (
                    <div className="flex gap-0.5 mt-0.5">
                      {hasIncome && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                      {hasExpense && <div className="w-1.5 h-1.5 rounded-full bg-red-500" />}
                      {hasPending && <div className="w-1.5 h-1.5 rounded-full bg-warning" />}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-4 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Receita</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500" /> Despesa</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-warning" /> Pendente</span>
            <span className="flex items-center gap-1"><div className="w-3 h-3 rounded border border-dashed border-warning/50 opacity-50" /> Futuro pendente</span>
          </div>
        </motion.div>

        {/* Day detail panel */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-card rounded-2xl p-5 border border-border">
          {selectedDay ? (
            <>
              <h3 className="font-bold text-sm mb-1">
                {selectedDay} de {currentMonth.toLocaleDateString('pt-BR', { month: 'long' })}
              </h3>
              {txByDay[selectedDay] && (
                <div className="flex gap-3 mb-3 text-xs">
                  <span className="text-emerald-600">+{showValues ? formatCurrency(txByDay[selectedDay].income) : '••••'}</span>
                  <span className="text-red-500">-{showValues ? formatCurrency(txByDay[selectedDay].expense) : '••••'}</span>
                </div>
              )}
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {selectedTxs.map((tx: any) => {
                  const isFuturePendingTx = new Date(tx.date) > today && !tx.paid;
                  return (
                    <div key={tx.id} className={`flex items-center justify-between py-2 px-3 rounded-xl bg-secondary/50 ${isFuturePendingTx ? 'opacity-60 border border-dashed border-warning/30' : ''}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm">{tx.category?.icon || '📦'}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{tx.description}</p>
                          <p className="text-[10px] text-muted-foreground">{tx.category?.name || 'Sem categoria'}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2">
                        <p className={`text-sm font-medium ${tx.type === 'income' ? 'text-emerald-600' : ''}`}>
                          {tx.type === 'income' ? '+' : '-'}{showValues ? formatCurrency(Number(tx.amount)) : '••••'}
                        </p>
                        {!tx.paid && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-warning/10 text-warning font-medium">Pendente</span>
                        )}
                      </div>
                    </div>
                  );
                })}
                {selectedTxs.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">Nenhuma transação neste dia.</p>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Calendar className="w-8 h-8 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">Selecione um dia para ver os detalhes</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default CalendarPage;

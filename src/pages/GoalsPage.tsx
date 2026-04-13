import { useGoals } from '@/hooks/useGoals';
import { useAccounts } from '@/hooks/useAccounts';
import { useProfile } from '@/hooks/useProfile';
import { useTransactions } from '@/hooks/useTransactions';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion } from 'framer-motion';
import {
  Plus, Target, Trash2, Calculator, Wallet, TrendingUp,
  Calendar, ArrowUpDown, SlidersHorizontal, X, Pencil, ChevronDown, RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useState, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { GoalCard } from '@/components/GoalCard';
import { GoalsSummary } from '@/components/GoalsSummary';
import { GoalsChart } from '@/components/GoalsChart';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const ITEMS_PER_PAGE = 20;
const SORT_LABELS: Record<string, string> = { name: 'Nome A-Z', date: 'Data limite', amount: 'Valor' };

// Compute goal status from data
type GoalStatus = 'not_started' | 'in_progress' | 'finished' | 'cancelled';

const getGoalStatus = (goal: any): GoalStatus => {
  const pct = Number(goal.target_amount) > 0
    ? (Number(goal.current_amount) / Number(goal.target_amount)) * 100
    : 0;
  if (pct >= 100) return 'finished';
  if (goal.deadline && new Date(goal.deadline) < new Date() && pct < 100) return 'cancelled';
  if (pct > 0) return 'in_progress';
  return 'not_started';
};

const statusConfig: Record<GoalStatus, { label: string; color: string; bg: string; dot: string; ring?: string }> = {
  not_started: { label: 'Not started', color: '#f97316', bg: 'bg-orange-50 dark:bg-orange-950/30', dot: 'bg-orange-500' },
  in_progress: { label: 'In progress', color: '#10b981', bg: 'bg-emerald-50 dark:bg-emerald-950/30', dot: 'bg-emerald-500' },
  finished: { label: 'Finished', color: '#6366f1', bg: 'bg-indigo-50 dark:bg-indigo-950/30', dot: 'bg-indigo-500' },
  cancelled: { label: 'Canceled', color: '#ef4444', bg: 'bg-red-50 dark:bg-red-950/30', dot: 'bg-red-500' },
};

const GoalsPage = () => {
  const isMobile = useIsMobile();
  const { goals, isLoading, addGoal, updateGoal, deleteGoal, contribute } = useGoals();
  const { accounts } = useAccounts();
  const { allTransactions } = useTransactions();
  const { profile } = useProfile();
  const { toast } = useToast();
  const showValues = !(profile?.hide_values);

  // Form state
  const [showAdd, setShowAdd] = useState(false);
  const [showContribute, setShowContribute] = useState<string | null>(null);
  const [showSimulator, setShowSimulator] = useState<string | null>(null);
  const [simAmount, setSimAmount] = useState(500);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [color, setColor] = useState('#10B981');
  const [linkedAccountId, setLinkedAccountId] = useState('');
  const [contributeAmount, setContributeAmount] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [autoAmount, setAutoAmount] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState<GoalStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'amount'>('name');
  const [currentPage, setCurrentPage] = useState(1);

  // Computed
  const goalsWithStatus = useMemo(() => {
    return goals.map(g => ({ ...g, status: getGoalStatus(g) }));
  }, [goals]);

  const filteredGoals = useMemo(() => {
    let filtered = statusFilter === 'all'
      ? goalsWithStatus
      : goalsWithStatus.filter(g => g.status === statusFilter);

    filtered = [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'amount') return Number(b.target_amount) - Number(a.target_amount);
      if (sortBy === 'date') return (a.deadline || '9999').localeCompare(b.deadline || '9999');
      return 0;
    });

    return filtered;
  }, [goalsWithStatus, statusFilter, sortBy]);

  const totalPages = Math.ceil(filteredGoals.length / ITEMS_PER_PAGE);
  const paginatedGoals = useMemo(
    () => filteredGoals.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filteredGoals, currentPage]
  );

  // Status counts
  const statusCounts = useMemo(() => {
    const counts = { not_started: 0, in_progress: 0, finished: 0, cancelled: 0 };
    goalsWithStatus.forEach(g => counts[g.status]++);
    return counts;
  }, [goalsWithStatus]);

  // Savings overview: monthly contributions (income from goal-linked accounts)
  const savingsChartData = useMemo(() => {
    const now = new Date();
    const months: { month: string; amount: number }[] = [];

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short' });
      const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

      // Sum income transactions in this month (as proxy for savings)
      const monthAmount = (allTransactions || [])
        .filter((t: any) => t.type === 'income' && t.date?.startsWith(yearMonth))
        .reduce((s: number, t: any) => s + Number(t.amount), 0);

      months.push({ month: monthLabel, amount: monthAmount });
    }
    return months;
  }, [allTransactions]);

  const getMonthlyNeeded = (goal: any) => {
    if (!goal.deadline) return null;
    const remaining = Number(goal.target_amount) - Number(goal.current_amount);
    if (remaining <= 0) return 0;
    const months = Math.max(1, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 30)));
    return remaining / months;
  };

  const handleAdd = async () => {
    if (!name.trim() || !targetAmount || parseFloat(targetAmount) <= 0) return;
    try {
      await addGoal.mutateAsync({
        name, target_amount: parseFloat(targetAmount), deadline: deadline || null,
        color, linked_account_id: linkedAccountId || null,
        auto_amount: autoAmount ? parseFloat(autoAmount) : null,
      } as any);
      setShowAdd(false); setName(''); setTargetAmount(''); setDeadline(''); setLinkedAccountId(''); setAutoAmount('');
      toast({ title: 'Meta criada!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleContribute = async () => {
    if (!showContribute || !contributeAmount || parseFloat(contributeAmount) <= 0) return;
    try {
      await contribute.mutateAsync({ id: showContribute, amount: parseFloat(contributeAmount) });
      setShowContribute(null); setContributeAmount('');
      toast({ title: 'Aporte realizado!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteGoal.mutateAsync(deleteId);
      toast({ title: 'Meta removida' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
    setDeleteId(null);
  };

  // ==================== LOADING ====================
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-5 pt-12 space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  // Shared sheets/dialogs (used by both desktop and mobile)
  const renderSheets = () => (
    <>
      {/* Add Goal Sheet */}
      <ResponsiveSheet open={showAdd} onOpenChange={setShowAdd} title="Nova Meta">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Viagem Europa" maxLength={100} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Valor alvo (R$)</Label>
            <Input type="number" min="0.01" step="0.01" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} placeholder="10000" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Prazo (opcional)</Label>
            <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Vincular a uma conta (opcional)</Label>
            <Select value={linkedAccountId} onValueChange={setLinkedAccountId}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Nenhuma conta" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhuma</SelectItem>
                {accounts.filter(a => !a.archived).map(acc => (
                  <SelectItem key={acc.id} value={acc.id}>{acc.name} — {formatCurrency(Number(acc.balance))}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cor</Label>
            <Input type="color" value={color} onChange={e => setColor(e.target.value)} className="mt-1 h-12 rounded-xl w-20" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Aporte mensal automático (R$) — opcional</Label>
            <Input type="number" min="0" step="0.01" value={autoAmount} onChange={e => setAutoAmount(e.target.value)} placeholder="Ex: 500" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            <p className="text-[10px] text-muted-foreground mt-1">Valor aplicado automaticamente todo mês ao gerar recorrências</p>
          </div>
          <Button onClick={handleAdd} disabled={addGoal.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            {addGoal.isPending ? 'Salvando...' : 'Criar Meta'}
          </Button>
        </div>
      </ResponsiveSheet>

      {/* Contribute Sheet */}
      <ResponsiveSheet open={!!showContribute} onOpenChange={() => setShowContribute(null)} title="Fazer Aporte" maxHeight="max-h-[60vh]">
        <div className="space-y-4">
          {showContribute && (() => {
            const goal = goals.find(g => g.id === showContribute);
            const remaining = goal ? Number(goal.target_amount) - Number(goal.current_amount) : 0;
            return (
              <div className="glass-card rounded-xl p-3 text-center">
                <p className="text-xs text-muted-foreground">Falta</p>
                <p className="text-lg font-bold text-balance" style={{ color: goal?.color }}>
                  {showValues ? formatCurrency(Math.max(0, remaining)) : '••••••'}
                </p>
              </div>
            );
          })()}
          <div>
            <Label className="text-xs text-muted-foreground">Valor (R$)</Label>
            <Input type="number" min="0.01" step="0.01" value={contributeAmount} onChange={e => setContributeAmount(e.target.value)} placeholder="100,00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <Button onClick={handleContribute} disabled={contribute.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            {contribute.isPending ? 'Salvando...' : 'Confirmar Aporte'}
          </Button>
        </div>
      </ResponsiveSheet>

      {/* Simulator Sheet */}
      <ResponsiveSheet open={!!showSimulator} onOpenChange={() => setShowSimulator(null)} title="Simulador de Aporte" maxHeight="max-h-[70vh]">
        {showSimulator && (() => {
          const goal = goals.find(g => g.id === showSimulator);
          if (!goal) return null;
          const remaining = Math.max(0, Number(goal.target_amount) - Number(goal.current_amount));
          const monthsNeeded = simAmount > 0 ? Math.ceil(remaining / simAmount) : Infinity;
          const estimatedDate = new Date();
          estimatedDate.setMonth(estimatedDate.getMonth() + monthsNeeded);

          return (
            <div className="space-y-5">
              <div className="glass-card rounded-xl p-3 text-center">
                <p className="text-xs text-muted-foreground">Falta para {goal.name}</p>
                <p className="text-lg font-bold text-balance" style={{ color: goal.color }}>{showValues ? formatCurrency(remaining) : '••••••'}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">E se eu poupar por mês?</Label>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-primary w-28">{showValues ? formatCurrency(simAmount) : '••••••'}</span>
                  <Slider value={[simAmount]} onValueChange={([v]) => setSimAmount(v)} min={50} max={Math.max(remaining, 5000)} step={50} className="flex-1" />
                </div>
              </div>
              <div className="glass-card rounded-xl p-4 text-center space-y-2">
                <p className="text-xs text-muted-foreground">Previsão de conclusão</p>
                {monthsNeeded !== Infinity && monthsNeeded > 0 ? (
                  <>
                    <p className="text-2xl font-bold font-display" style={{ color: goal.color }}>
                      {monthsNeeded} {monthsNeeded === 1 ? 'mês' : 'meses'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Aproximadamente em {estimatedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Defina um valor de aporte</p>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Atual</span><span>Meta</span>
                </div>
                <div className="h-3 bg-secondary rounded-full overflow-hidden relative">
                  <div className="h-full gradient-primary rounded-full" style={{ width: `${(Number(goal.current_amount) / Number(goal.target_amount)) * 100}%` }} />
                </div>
              </div>
            </div>
          );
        })()}
      </ResponsiveSheet>

      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Excluir meta"
        description="Deseja excluir esta meta? Essa ação não pode ser desfeita."
        isPending={deleteGoal.isPending}
      />
    </>
  );

  // ==================== DESKTOP VIEW ====================
  if (!isMobile) {
    return (
      <div className="px-6 py-6 max-w-[1600px] mx-auto space-y-6">
        {/* Header Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Calendar button - pill */}
            <button className="flex items-center justify-center h-10 px-3.5 rounded-full border border-border bg-card hover:bg-muted transition-colors">
              <Calendar className="w-4 h-4 text-muted-foreground" />
            </button>

            {/* This year button - pill */}
            <button className="flex items-center justify-center h-10 px-4 rounded-full border border-border bg-card hover:bg-muted transition-colors">
              <span className="text-xs font-medium text-foreground">This year</span>
            </button>

            {/* Reorder button - pill */}
            <button className="flex items-center justify-center h-10 w-10 rounded-full border border-border bg-card hover:bg-muted transition-colors">
              <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
            </button>

            {/* Sort by - pill */}
            <Select value={sortBy} onValueChange={(v) => { setSortBy(v as typeof sortBy); setCurrentPage(1); }}>
              <SelectTrigger className="flex items-center justify-center h-10 px-4 rounded-full border border-border bg-card hover:bg-muted transition-colors w-auto shadow-none focus:ring-0">
                <SelectValue>{SORT_LABELS[sortBy]}</SelectValue>
                <ChevronDown className="w-3.5 h-3.5 ml-1 text-muted-foreground" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Name A-Z</SelectItem>
                <SelectItem value="date">Due Date</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
              </SelectContent>
            </Select>

            {/* Filter button - pill */}
            <button className="flex items-center justify-center h-10 w-10 rounded-full border border-border bg-card hover:bg-muted transition-colors">
              <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>

          {/* Add new goal button - pill purple */}
          <Button
            onClick={() => setShowAdd(true)}
            className="h-10 px-5 gap-2 rounded-full font-medium text-sm shadow-none text-white hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#00FF7F' }}
          >
            <Plus className="w-4 h-4" />
            <span>Add new goal</span>
          </Button>
        </div>

        {/* Filter Pills Row */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Active status filter - pill */}
          {statusFilter !== 'all' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-primary/20 text-primary text-xs font-medium"
              style={{ backgroundColor: 'rgba(139, 92, 246, 0.08)' }}
            >
              {statusConfig[statusFilter].label}
              <button
                onClick={() => setStatusFilter('all')}
                className="ml-0.5 hover:bg-primary/20 rounded-full p-0.5 transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}

          {/* Due date filter - pill */}
          <button className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-muted transition-colors">
            Due date
            <ChevronDown className="w-3 h-3" />
          </button>

          {/* Amount filter - pill */}
          <button className="flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground hover:bg-muted transition-colors">
            Amount
            <ChevronDown className="w-3 h-3" />
          </button>

          {/* Reset all - text only */}
          <button
            onClick={() => { setStatusFilter('all'); setSortBy('name'); }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors group"
          >
            <RefreshCw className="w-3 h-3 group-hover:rotate-180 transition-transform duration-500" />
            Reset all
          </button>

          {/* Items count */}
          <div className="ml-auto text-xs text-muted-foreground">
            {filteredGoals.length} items
          </div>
        </div>

        {/* Goals Grid */}
        {goals.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-[400px] flex flex-col items-center justify-center bg-card/20 backdrop-blur-md border border-dashed border-border/50 rounded-[32px] text-center"
          >
            <div className="w-24 h-24 bg-primary/5 rounded-full flex items-center justify-center mb-6">
              <Target className="w-12 h-12 text-primary/20" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-foreground/80">No goals found</h3>
            <p className="text-muted-foreground max-w-xs mb-8">Start planning your future today by creating your first goal.</p>
            <Button onClick={() => setShowAdd(true)} className="rounded-2xl px-8 h-12 font-bold">Create first goal</Button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {paginatedGoals.map((goal, i) => (
              <GoalCard
                key={goal.id}
                goal={goal as any}
                status={goal.status}
                showValues={showValues}
                onEdit={setShowContribute}
                onDelete={setDeleteId}
                index={i}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center mt-6">
            <Pagination>
              <PaginationContent>
                <PaginationPrevious href="#" onClick={e => { e.preventDefault(); setCurrentPage(p => Math.max(1, p - 1)); }} />
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <PaginationLink key={page} href="#" onClick={e => { e.preventDefault(); setCurrentPage(page); }} isActive={page === currentPage}>
                    {page}
                  </PaginationLink>
                ))}
                <PaginationNext href="#" onClick={e => { e.preventDefault(); setCurrentPage(p => Math.min(totalPages, p + 1)); }} />
              </PaginationContent>
            </Pagination>
          </div>
        )}

        {/* Bottom Dashboard Widgets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          <div className="lg:col-span-4">
            <GoalsSummary
              total={goals.length}
              counts={statusCounts}
              activeFilter={statusFilter}
              onFilterChange={setStatusFilter}
            />
          </div>
          <div className="lg:col-span-8 min-h-[380px]">
            <GoalsChart data={savingsChartData} />
          </div>
        </div>

        {renderSheets()}
      </div>
    );
  }

  // ==================== MOBILE VIEW (preserved) ====================
  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-8 md:pt-0">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold">Metas</h1>
          <Button onClick={() => setShowAdd(true)} size="sm" className="gradient-primary text-primary-foreground rounded-xl">
            <Plus className="w-4 h-4 mr-1" /> Nova Meta
          </Button>
        </div>

        <div className="space-y-4">
          {paginatedGoals.map((goal, i) => {
            const pct = Number(goal.target_amount) > 0
              ? Math.min((Number(goal.current_amount) / Number(goal.target_amount)) * 100, 100)
              : 0;
            const daysLeft = goal.deadline
              ? Math.max(0, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
              : null;
            const monthlyNeeded = getMonthlyNeeded(goal);
            const linkedAcc = goal.linked_account_id ? accounts.find(a => a.id === goal.linked_account_id) : null;

            return (
              <motion.div
                key={goal.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="glass-card rounded-2xl p-5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: goal.color + '20' }}>
                      <Target className="w-5 h-5" style={{ color: goal.color }} />
                    </div>
                    <div>
                      <p className="font-medium">{goal.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {daysLeft !== null && (
                          <p className="text-xs text-muted-foreground">{daysLeft} dias restantes</p>
                        )}
                        {linkedAcc && (
                          <span className="flex items-center gap-1 text-[10px] bg-secondary px-1.5 py-0.5 rounded-md text-muted-foreground">
                            <Wallet className="w-2.5 h-2.5" /> {linkedAcc.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setDeleteId(goal.id)} className="p-1.5 rounded-lg hover:bg-destructive/10">
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </button>
                </div>

                <div className="mb-2">
                  <Progress value={pct} className="h-3" />
                </div>

                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-sm font-semibold text-balance" style={{ color: goal.color }}>
                      {showValues ? formatCurrency(Number(goal.current_amount)) : '••••••'}
                    </span>
                    <span className="text-xs text-muted-foreground"> / {showValues ? formatCurrency(Number(goal.target_amount)) : '••••••'}</span>
                  </div>
                  <Button
                    size="sm" variant="outline" className="rounded-xl text-xs"
                    onClick={() => setShowContribute(goal.id)}
                  >
                    Aportar
                  </Button>
                  <Button
                    size="sm" variant="ghost" className="rounded-xl text-xs"
                    onClick={() => { setShowSimulator(goal.id); setSimAmount(monthlyNeeded ? Math.round(monthlyNeeded) : 500); }}
                  >
                    <TrendingUp className="w-3 h-3 mr-1" /> Simular
                  </Button>
                </div>

                {monthlyNeeded !== null && monthlyNeeded > 0 && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
                    <Calculator className="w-3.5 h-3.5 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      Aporte necessário: <span className="font-medium text-foreground">{showValues ? formatCurrency(monthlyNeeded) + '/mês' : '••••••'}</span>
                    </p>
                  </div>
                )}

                <p className="text-xs text-muted-foreground text-right mt-1">{pct.toFixed(0)}%</p>
              </motion.div>
            );
          })}
        </div>

        {goals.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Target className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nenhuma meta definida</p>
            <p className="text-xs mt-1">Crie metas e acompanhe seu progresso</p>
          </div>
        )}
      </div>

      {renderSheets()}
    </div>
  );
};

export default GoalsPage;

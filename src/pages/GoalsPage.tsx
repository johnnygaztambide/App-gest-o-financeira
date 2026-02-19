import { useGoals } from '@/hooks/useGoals';
import { useAccounts } from '@/hooks/useAccounts';
import { useProfile } from '@/hooks/useProfile';
import { useTransactions } from '@/hooks/useTransactions';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion } from 'framer-motion';
import {
  Plus, Target, Trash2, Calculator, Wallet, TrendingUp,
  Calendar, ArrowUpDown, SlidersHorizontal, X, Pencil, ChevronRight,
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
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const formatCompact = (v: number) => {
  if (v >= 1000) return `R$ ${(v / 1000).toFixed(1)}k`;
  return `R$ ${v.toFixed(0)}`;
};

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

const statusConfig: Record<GoalStatus, { label: string; color: string; bg: string; dot: string }> = {
  not_started: { label: 'Não iniciada', color: '#f97316', bg: 'bg-orange-50 dark:bg-orange-950/30', dot: 'bg-orange-500' },
  in_progress: { label: 'Em progresso', color: '#10b981', bg: 'bg-emerald-50 dark:bg-emerald-950/30', dot: 'bg-emerald-500' },
  finished: { label: 'Concluída', color: '#6366f1', bg: 'bg-indigo-50 dark:bg-indigo-950/30', dot: 'bg-indigo-500' },
  cancelled: { label: 'Expirada', color: '#ef4444', bg: 'bg-red-50 dark:bg-red-950/30', dot: 'bg-red-500' },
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
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Metas Financeiras</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Crie metas e acompanhe seu progresso de poupança</p>
          </div>
          <Button onClick={() => setShowAdd(true)} className="gradient-primary text-primary-foreground rounded-xl gap-2">
            <Plus className="w-4 h-4" /> Nova meta
          </Button>
        </div>

        {/* Filter toolbar */}
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <button className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 hover:bg-secondary transition-colors text-muted-foreground">
            <Calendar className="w-3 h-3" /> Este ano
          </button>
          <button className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 hover:bg-secondary transition-colors text-muted-foreground">
            <ArrowUpDown className="w-3 h-3" />
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
              <SelectTrigger className="border-0 h-auto p-0 bg-transparent text-xs shadow-none focus:ring-0 w-auto gap-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="name">Ordenar: Nome A-Z</SelectItem>
                <SelectItem value="date">Ordenar: Prazo</SelectItem>
                <SelectItem value="amount">Ordenar: Valor</SelectItem>
              </SelectContent>
            </Select>
          </button>
          <button className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 hover:bg-secondary transition-colors text-muted-foreground">
            <SlidersHorizontal className="w-3 h-3" />
          </button>
        </div>

        {/* Status filter pills */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {statusFilter !== 'all' && (
            <span className="flex items-center gap-1 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">
              {statusConfig[statusFilter].label}
              <button onClick={() => setStatusFilter('all')}><X className="w-3 h-3" /></button>
            </span>
          )}
          {(['in_progress', 'not_started', 'finished', 'cancelled'] as GoalStatus[])
            .filter(s => s !== statusFilter)
            .map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                {statusConfig[s].label} ↓
              </button>
            ))}
          {statusFilter !== 'all' && (
            <button onClick={() => setStatusFilter('all')} className="text-xs text-muted-foreground hover:text-foreground ml-2">
              Limpar filtros
            </button>
          )}
          <span className="text-xs text-muted-foreground ml-auto">{filteredGoals.length} itens</span>
        </div>

        {/* Empty state */}
        {goals.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card rounded-2xl border p-12 text-center mb-6"
          >
            <div className="w-48 h-48 mx-auto mb-6 flex items-center justify-center opacity-80">
              <Target className="w-24 h-24 text-primary/20" />
            </div>
            <h3 className="text-lg font-semibold mb-1">Você ainda não adicionou nenhuma meta</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Comece a planejar seu futuro agora! Crie sua primeira meta e comece a poupar
            </p>
            <Button onClick={() => setShowAdd(true)} className="gradient-primary text-primary-foreground rounded-xl gap-2">
              <Plus className="w-4 h-4" /> Nova meta
            </Button>
          </motion.div>
        )}

        {/* Goal Cards Grid */}
        {filteredGoals.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {filteredGoals.map((goal, i) => {
              const pct = Number(goal.target_amount) > 0
                ? Math.min((Number(goal.current_amount) / Number(goal.target_amount)) * 100, 100)
                : 0;
              const remaining = Math.max(0, Number(goal.target_amount) - Number(goal.current_amount));
              const sc = statusConfig[goal.status];

              return (
                <motion.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-card rounded-2xl border p-5 group relative"
                >
                  {/* Header row */}
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-sm truncate pr-2">{goal.name}</h3>
                    <button
                      onClick={() => { setShowContribute(goal.id); }}
                      className="p-1 rounded-lg hover:bg-secondary transition-colors flex-shrink-0"
                      title="Aportar"
                    >
                      <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>

                  {/* Due date */}
                  <p className="text-[11px] text-muted-foreground mb-3">
                    {goal.deadline
                      ? `Prazo — ${new Date(goal.deadline + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`
                      : 'Sem prazo definido'}
                  </p>

                  {/* Amount */}
                  <div className="mb-3">
                    <span className="text-xl font-bold font-display">
                      {showValues ? formatCurrency(Number(goal.current_amount)).split(',')[0] : '••••'}
                    </span>
                    {showValues && (
                      <span className="text-xl font-bold text-muted-foreground/40">
                        ,{formatCurrency(Number(goal.current_amount)).split(',')[1]}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground ml-0.5">
                      /{showValues ? formatCurrency(Number(goal.target_amount)) : '••••'}
                    </span>
                  </div>

                  {/* Progress bar with milestones */}
                  <div className="mb-2">
                    <div className="h-1.5 bg-secondary rounded-full overflow-hidden relative">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: sc.color }}
                      />
                      {/* Milestone markers */}
                      {[25, 50, 75].map(m => (
                        <div
                          key={m}
                          className={`absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full border ${pct >= m ? 'bg-card border-current' : 'bg-secondary border-border'}`}
                          style={{ left: `${m}%`, color: pct >= m ? sc.color : undefined }}
                          title={`${m}%`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="px-1.5 py-0.5 rounded font-medium" style={{ color: sc.color, backgroundColor: sc.color + '15' }}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>

                  {/* Remaining */}
                  <div className="mt-2 pt-2 border-t border-border/50">
                    <p className="text-[10px] text-muted-foreground">Falta para completar</p>
                    <p className="text-xs font-semibold">
                      {showValues ? formatCurrency(remaining) : '••••'}
                    </p>
                  </div>

                  {/* Delete button (shown on hover) */}
                  <button
                    onClick={() => setDeleteId(goal.id)}
                    className="absolute top-2 right-10 p-1 rounded-lg hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3 h-3 text-destructive" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Bottom Row: Total Goals + Savings Overview */}
        <div className="grid grid-cols-12 gap-6">
          {/* Total Goals */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="col-span-5 bg-card rounded-2xl border p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-base">Total de metas</h3>
              <span className="text-xs text-muted-foreground">Este ano</span>
            </div>

            <p className="text-4xl font-display font-bold mb-6">{goals.length}</p>

            <div className="grid grid-cols-2 gap-3">
              {(['not_started', 'in_progress', 'cancelled', 'finished'] as GoalStatus[]).map(s => {
                const sc = statusConfig[s];
                return (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s === statusFilter ? 'all' : s)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl transition-colors ${statusFilter === s ? 'ring-2 ring-primary/30' : ''
                      } hover:bg-muted/50`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${sc.bg}`}>
                      <Target className="w-4 h-4" style={{ color: sc.color }} />
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] text-muted-foreground leading-tight">{sc.label}</p>
                      <p className="text-lg font-bold leading-tight">{statusCounts[s]}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Savings Overview Chart */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="col-span-7 bg-card rounded-2xl border p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-base">Visão geral das poupanças</h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="text-primary font-medium border-b-2 border-primary pb-0.5">Este ano</span>
                <span className="text-muted-foreground hover:text-foreground cursor-pointer">Mesmo período ano anterior</span>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={savingsChartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCompact(v)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => formatCurrency(value)}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  fill="url(#savingsGrad)"
                  name="Savings"
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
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
          {goals.map((goal, i) => {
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

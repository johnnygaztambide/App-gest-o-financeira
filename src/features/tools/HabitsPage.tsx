import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Flame, Plus, Trash2, Trophy, TrendingUp, TrendingDown,
  AlertTriangle, RefreshCw, Star, Lock, Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useHabits } from '@/features/tools/hooks/useHabits';
import { useCategories } from '@/shared/hooks/useCategories';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useToast } from '@/hooks/use-toast';
import { useHabitBadges } from '@/features/tools/hooks/useHabitBadges';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { formatCurrency } from '@/lib/format';
import { startOfWeek, endOfWeek, subWeeks, isWithinInterval } from 'date-fns';

// ━━━ Helpers ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function getWeeklySpend(transactions: any[], categoryId: string | null, weekOffset: number): number {
  const now = new Date();
  const start = startOfWeek(subWeeks(now, weekOffset), { weekStartsOn: 0 });
  const end = endOfWeek(subWeeks(now, weekOffset), { weekStartsOn: 0 });
  return transactions
    .filter(t =>
      t.type === 'expense' &&
      (!categoryId || t.category_id === categoryId) &&
      isWithinInterval(new Date(t.date + 'T12:00:00'), { start, end })
    )
    .reduce((s, t) => s + Number(t.amount), 0);
}

function computeStreak(weeklyHistory: { ok: boolean }[]): number {
  let count = 0;
  for (let i = weeklyHistory.length - 1; i >= 0; i--) {
    if (weeklyHistory[i].ok) count++;
    else break;
  }
  return count;
}

// ━━━ StreakBar ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function StreakBar({ ok }: { ok: boolean }) {
  return (
    <div className={`w-5 h-8 rounded-md transition-colors ${ok ? 'bg-income' : 'bg-expense/40'}`} />
  );
}

// ━━━ HabitCard ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function HabitCard({
  habit, transactions, categories, onDelete,
}: {
  habit: any; transactions: any[]; categories: any[]; onDelete: () => void;
}) {
  const cat = categories.find(c => c.id === habit.category_id);
  const weeklyHistory = useMemo(() =>
    Array.from({ length: 12 }, (_, i) => {
      const spend = getWeeklySpend(transactions, habit.category_id, i);
      return { spend, ok: spend <= habit.weekly_limit };
    }).reverse(),
    [transactions, habit]
  );

  const streak = computeStreak(weeklyHistory);
  const score = weeklyHistory.filter(w => w.ok).length;
  const thisWeek = weeklyHistory[weeklyHistory.length - 1];

  const badge =
    streak >= 12 ? { label: 'Mestre 🏆', color: 'text-yellow-500' } :
    streak >= 4  ? { label: 'Em progresso 🔓', color: 'text-orange-500' } :
                   { label: 'Quebrou o ritmo 💡', color: 'text-muted-foreground' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-2xl p-5"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">{cat?.icon || '📊'}</span>
            <h3 className="font-semibold text-foreground">{habit.name}</h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Limite: {formatCurrency(habit.weekly_limit)}/semana · {cat?.name || 'Todas as categorias'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-2xl font-bold text-foreground">{score}</p>
            <p className="text-xs text-muted-foreground">semanas ok</p>
          </div>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors ml-2"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-1 mb-3">
        {weeklyHistory.map((w, i) => <StreakBar key={i} ok={w.ok} />)}
      </div>

      <div className="flex items-center justify-between">
        <span className={`text-xs font-medium ${badge.color}`}>{badge.label}</span>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          {thisWeek.ok
            ? <TrendingDown className="w-3 h-3 text-income" />
            : <TrendingUp className="w-3 h-3 text-expense" />}
          Esta semana: {formatCurrency(thisWeek.spend)}
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1 text-xs text-orange-500 font-medium">
            <Flame className="w-3 h-3" /> {streak}x seguidas
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ━━━ BadgesPanel ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function BadgesPanel({ maxStreak }: { maxStreak: number }) {
  const { badges, checkAndUnlock } = useHabitBadges(maxStreak);

  useEffect(() => {
    checkAndUnlock(maxStreak);
  }, [maxStreak]);

  const unlocked = badges.filter(b => b.unlocked);
  const locked = badges.filter(b => !b.unlocked);

  return (
    <div className="space-y-6">
      {/* Unlocked */}
      {unlocked.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Conquistados ({unlocked.length})
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {unlocked.map(badge => (
              <motion.div
                key={badge.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-card border border-border rounded-2xl p-4 text-center"
              >
                <div className="text-4xl mb-2">{badge.emoji}</div>
                <p className="font-semibold text-sm text-foreground">{badge.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{badge.description}</p>
                {badge.unlockedAt && (
                  <p className="text-xs text-primary mt-1">
                    {new Date(badge.unlockedAt).toLocaleDateString('pt-BR')}
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Locked */}
      {locked.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Próximas conquistas ({locked.length})
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {locked.map(badge => (
              <div
                key={badge.id}
                className="bg-muted/30 border border-border/50 rounded-2xl p-4 text-center opacity-60"
              >
                <div className="text-4xl mb-2 grayscale">{badge.emoji}</div>
                <p className="font-semibold text-sm text-muted-foreground">{badge.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{badge.description}</p>
                <div className="flex items-center justify-center gap-1 mt-2 text-xs text-muted-foreground">
                  <Lock className="w-3 h-3" />
                  {badge.requirement} semanas
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {unlocked.length === 0 && locked.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Star className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Crie hábitos para desbloquear conquistas</p>
        </div>
      )}
    </div>
  );
}

// ━━━ Main Page ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export default function HabitsPage() {
  const { habits, isLoading, isError, refetch, addHabit, deleteHabit } = useHabits();
  const { categories } = useCategories();
  const { allTransactions } = useTransactions();
  const { toast } = useToast();

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', category_id: '', weekly_limit: '' });

  // Compute max streak across all habits for badges
  const maxStreak = useMemo(() => {
    if (!habits.length || !allTransactions.length) return 0;
    return Math.max(...habits.map(habit => {
      const history = Array.from({ length: 52 }, (_, i) => {
        const spend = getWeeklySpend(allTransactions, habit.category_id, i);
        return { ok: spend <= habit.weekly_limit };
      }).reverse();
      return computeStreak(history);
    }));
  }, [habits, allTransactions]);

  const handleCreate = async () => {
    if (!form.name || !form.weekly_limit) return;
    try {
      await addHabit.mutateAsync({
        name: form.name,
        category_id: form.category_id || null,
        weekly_limit: parseFloat(form.weekly_limit),
      });
      toast({ title: 'Hábito criado!' });
      setShowCreate(false);
      setForm({ name: '', category_id: '', weekly_limit: '' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2].map(i => <Skeleton key={i} className="h-40 rounded-2xl" />)}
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
          <h3 className="text-lg font-semibold text-foreground">Ops, algo deu errado.</h3>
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Trophy className="w-6 h-6 text-primary" /> Hábitos Financeiros
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitore consistência de gastos e desbloqueie conquistas
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} size="sm" className="rounded-xl">
          <Plus className="w-4 h-4 mr-1.5" /> Novo Hábito
        </Button>
      </div>

      {/* Streak summary */}
      {maxStreak > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-orange-500/10 to-amber-500/10 border border-orange-500/20 rounded-2xl p-4 flex items-center gap-3"
        >
          <Flame className="w-6 h-6 text-orange-500 flex-shrink-0" />
          <div>
            <p className="font-semibold text-foreground">
              {maxStreak} semana{maxStreak !== 1 ? 's' : ''} seguida{maxStreak !== 1 ? 's' : ''}!
            </p>
            <p className="text-xs text-muted-foreground">Continue assim para desbloquear mais conquistas</p>
          </div>
          <Sparkles className="w-5 h-5 text-amber-500 ml-auto" />
        </motion.div>
      )}

      <Tabs defaultValue="habits">
        <TabsList className="mb-4">
          <TabsTrigger value="habits" className="gap-1.5">
            <Flame className="w-3.5 h-3.5" /> Hábitos
          </TabsTrigger>
          <TabsTrigger value="badges" className="gap-1.5">
            <Trophy className="w-3.5 h-3.5" /> Conquistas
          </TabsTrigger>
        </TabsList>

        <TabsContent value="habits">
          {habits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-3xl">🏆</div>
              <h3 className="font-semibold text-foreground mb-1">Nenhum hábito criado</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Defina limites semanais por categoria e acompanhe sua evolução
              </p>
              <Button onClick={() => setShowCreate(true)} className="rounded-xl">
                <Plus className="w-4 h-4 mr-1.5" /> Criar Hábito
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {habits.map(habit => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  transactions={allTransactions}
                  categories={categories}
                  onDelete={async () => {
                    await deleteHabit.mutateAsync(habit.id);
                    toast({ title: 'Hábito excluído' });
                  }}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="badges">
          <BadgesPanel maxStreak={maxStreak} />
        </TabsContent>
      </Tabs>

      {/* Create sheet */}
      <ResponsiveSheet
        open={showCreate}
        onOpenChange={setShowCreate}
        title="Novo Hábito"
        subtitle="Defina um limite semanal de gastos por categoria"
      >
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome do Hábito</Label>
            <Input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Controlar alimentação"
              className="mt-1 bg-secondary border-0 rounded-xl"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">
              Categoria (opcional — sem categoria = todos os gastos)
            </Label>
            <Select value={form.category_id} onValueChange={v => setForm(f => ({ ...f, category_id: v === '__all__' ? '' : v }))}>
              <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl">
                <SelectValue placeholder="Todas as categorias" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Todas as categorias</SelectItem>
                {categories.filter(c => c.type === 'expense').map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Limite Semanal (R$)</Label>
            <Input
              type="number"
              value={form.weekly_limit}
              onChange={e => setForm(f => ({ ...f, weekly_limit: e.target.value }))}
              placeholder="Ex: 200"
              className="mt-1 bg-secondary border-0 rounded-xl"
            />
          </div>
          <Button
            onClick={handleCreate}
            className="w-full rounded-xl"
            disabled={!form.name || !form.weekly_limit}
          >
            Criar Hábito
          </Button>
        </div>
      </ResponsiveSheet>
    </div>
  );
}

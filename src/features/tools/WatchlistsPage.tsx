import { getErrorMessage } from '@/lib/network-error';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useProfile } from '@/shared/hooks/useProfile';
import { useWatchlists } from '@/features/tools/hooks/useWatchlists';
import { useFinance } from '@/contexts/FinanceContext';
import { motion } from 'framer-motion';
import { Eye, Plus, Trash2, TrendingUp, TrendingDown, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { PillBar } from '@/shared/components/PillBar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, ReferenceLine, Cell } from 'recharts';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { ConfirmDeleteDialog } from '@/shared/components/ConfirmDeleteDialog';
import { formatCurrency } from '@/lib/format';

const WatchlistsPage = () => {
  const { currentMonth } = useFinance();
  const { transactions, allTransactions } = useTransactions(currentMonth);
  const { categories } = useCategories();
  const { profile } = useProfile();
  const { watchlists, isLoading, isError, refetch, addWatchlist, deleteWatchlist } = useWatchlists();
  const { toast } = useToast();
  const showValues = !(profile?.hide_values);

  const [showAdd, setShowAdd] = useState(false);
  const [newCatId, setNewCatId] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'target' | 'spent' | 'pct'>('name');

  const handleAdd = async () => {
    if (!newCatId || !newTarget) return;
    try {
      await addWatchlist.mutateAsync({ categoryId: newCatId, target: parseFloat(newTarget) });
      setShowAdd(false);
      setNewCatId('');
      setNewTarget('');
      toast({ title: 'Monitoramento adicionado!' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
  };

  const handleRemove = async () => {
    if (!deleteId) return;
    try {
      await deleteWatchlist.mutateAsync(deleteId);
      toast({ title: 'Monitoramento removido' });
    } catch (e: unknown) {
      toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
    }
    setDeleteId(null);
  };

  // Memoiza trends e gastos para evitar recalcular a cada render
  const trendsMap = useMemo(() => {
    const map: Record<string, { month: string; value: number }[]> = {};
    watchlists.forEach(wl => {
      const data: { month: string; value: number }[] = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
        const label = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        const spent = allTransactions
          .filter((t: any) => {
            const td = new Date(t.date);
            return t.type === 'expense' && t.category_id === wl.category_id &&
              td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
          })
          .reduce((s: number, t: any) => s + Number(t.amount), 0);
        data.push({ month: label, value: spent });
      }
      map[wl.category_id] = data;
    });
    return map;
  }, [watchlists, allTransactions, currentMonth]);

  const spentMap = useMemo(() => {
    const map: Record<string, number> = {};
    watchlists.forEach(wl => {
      map[wl.category_id] = transactions
        .filter((t: any) => t.type === 'expense' && t.category_id === wl.category_id)
        .reduce((s: number, t: any) => s + Number(t.amount), 0);
    });
    return map;
  }, [watchlists, transactions]);

  const getTrend = (categoryId: string) => trendsMap[categoryId] ?? [];

  const getCurrentSpent = (categoryId: string) => spentMap[categoryId] ?? 0;

  const availableCategories = categories.filter(c => c.type === 'expense' && !watchlists.some(w => w.category_id === c.id));

  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto pb-24">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="w-10 h-10 animate-spin text-primary/50" />
        </div>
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
            Ops, algo deu errado ao carregar seus monitoramentos.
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

  return (
    <div className="p-6 max-w-5xl mx-auto pb-24">
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-2xl font-bold">Monitoramento</h1>
        <div className="flex items-center gap-2">
          <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
            <SelectTrigger className="w-[180px] h-9">
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Categoria</SelectItem>
              <SelectItem value="target">Meta</SelectItem>
              <SelectItem value="spent">Gasto atual</SelectItem>
              <SelectItem value="pct">% Utilizado</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => setShowAdd(true)} size="sm" className="rounded-xl gap-1.5 gradient-primary text-primary-foreground">
            <Plus className="w-4 h-4" /> Novo
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-6">Acompanhe categorias específicas com metas mensais</p>

      {watchlists.length === 0 ? (
        <div className="text-center py-16">
          <Eye className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground text-sm">Nenhuma categoria monitorada.</p>
          <Button onClick={() => setShowAdd(true)} variant="outline" className="mt-4 rounded-xl">
            <Plus className="w-4 h-4 mr-2" /> Adicionar monitoramento
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {watchlists
            .map(wl => {
              const cat = categories.find(c => c.id === wl.category_id);
              const spent = getCurrentSpent(wl.category_id);
              const pct = wl.target > 0 ? Math.min((spent / wl.target) * 100, 100) : 0;
              const trend = getTrend(wl.category_id);
              const avg = trend.reduce((s, t) => s + t.value, 0) / 12;
              const lastMonth = trend[trend.length - 2]?.value || 0;
              const trendDirection = spent > lastMonth ? 'up' : 'down';
              return { wl, cat, spent, pct, trend, avg, trendDirection };
            })
            .sort((a, b) => {
              switch (sortBy) {
                case 'name': return (a.cat?.name || '').localeCompare(b.cat?.name || '');
                case 'target': return Number(b.wl.target) - Number(a.wl.target);
                case 'spent': return b.spent - a.spent;
                case 'pct': return b.pct - a.pct;
                default: return 0;
              }
            })
            .map(({ wl, cat, spent, pct, trend, avg, trendDirection }, idx) => {
              return (
                <motion.div
                  key={wl.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-card rounded-xl border p-5"
                >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{cat?.icon || '📝'}</span>
                    <div>
                      <h3 className="font-semibold text-sm">{cat?.name || 'Categoria'}</h3>
                      <p className="text-xs text-muted-foreground">
                        Meta: {showValues ? formatCurrency(wl.target) : '••••'} · Média 12m: {showValues ? formatCurrency(avg) : '••••'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-1 text-xs ${trendDirection === 'up' ? 'text-expense' : 'text-income'}`}>
                      {trendDirection === 'up' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      vs mês anterior
                    </div>
                    <button onClick={() => setDeleteId(wl.id)} className="p-1.5 rounded-lg hover:bg-destructive/10">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-bold ${pct >= 100 ? 'text-expense' : pct >= 80 ? 'text-warning' : 'text-income'}`}>
                      {showValues ? formatCurrency(spent) : '••••••'}
                    </span>
                    <span className="text-xs text-muted-foreground">{pct.toFixed(0)}%</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>

                <div className="h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))', fontSize: '11px' }} />
                      <ReferenceLine y={avg} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 3" label={{ value: 'Média', fontSize: 9, fill: 'hsl(var(--muted-foreground))' }} />
                      <Bar dataKey="value" barSize={22} shape={<PillBar />}>
                        {trend.map((entry, idx) => (
                          <Cell key={idx} fill={entry.value > avg && idx === trend.length - 1 ? 'hsl(var(--expense))' : 'hsl(var(--primary))'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            );
            })}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Monitorar Categoria</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Categoria</Label>
              <Select value={newCatId} onValueChange={setNewCatId}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {availableCategories.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Meta mensal (R$)</Label>
              <Input type="number" value={newTarget} onChange={e => setNewTarget(e.target.value)} placeholder="500" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <Button onClick={handleAdd} disabled={!newCatId || !newTarget || addWatchlist.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
              {addWatchlist.isPending ? 'Salvando...' : 'Adicionar Monitoramento'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={handleRemove}
        title="Excluir monitoramento"
        description="Deseja remover este monitoramento de categoria?"
        isPending={deleteWatchlist.isPending}
      />
    </div>
  );
};

export default WatchlistsPage;

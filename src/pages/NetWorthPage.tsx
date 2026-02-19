import { useState } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Plus, Trash2, DollarSign, PiggyBank, CreditCard, Target, BarChart3, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useNetWorth } from '@/hooks/useNetWorth';
import { useAccounts } from '@/hooks/useAccounts';
import { useGoals } from '@/hooks/useGoals';
import { useToast } from '@/hooks/use-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

export default function NetWorthPage() {
  const { liabilities, snapshots, isLoading, addLiability, deleteLiability, saveSnapshot } = useNetWorth();
  const { accounts } = useAccounts();
  const { goals } = useGoals();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', amount: '', category: 'loan', color: '#EF4444', due_date: '' });

  // Calculate assets
  const accountAssets = accounts.filter(a => !a.archived && a.include_in_total).reduce((s, a) => s + Number(a.balance), 0);
  const goalAssets = goals.reduce((s, g) => s + Number(g.current_amount), 0);
  const totalAssets = accountAssets + goalAssets;

  // Calculate liabilities
  const totalLiabilities = liabilities.reduce((s, l) => s + Number(l.amount), 0);

  const netWorth = totalAssets - totalLiabilities;

  const handleAdd = async () => {
    if (!form.name || !form.amount) return;
    try {
      await addLiability.mutateAsync({
        name: form.name,
        amount: Number(form.amount),
        category: form.category,
        color: form.color,
        due_date: form.due_date || null,
        notes: null,
      });
      setForm({ name: '', amount: '', category: 'loan', color: '#EF4444', due_date: '' });
      setOpen(false);
      toast({ title: 'Passivo adicionado' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const handleSaveSnapshot = async () => {
    try {
      await saveSnapshot.mutateAsync({
        date: new Date().toISOString().split('T')[0],
        assets: totalAssets,
        liabilities: totalLiabilities,
        net_worth: netWorth,
      });
      toast({ title: 'Snapshot salvo', description: 'Patrimônio registrado com sucesso.' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const chartData = snapshots.map(s => ({
    date: new Date(s.date).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
    patrimônio: Number(s.net_worth),
    ativos: Number(s.assets),
    passivos: Number(s.liabilities),
  }));

  if (isLoading) return (
    <div className="p-6 space-y-4">
      {[1,2,3].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}
    </div>
  );

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Patrimônio Líquido</h1>
          <p className="text-muted-foreground text-sm">Visão completa dos seus ativos e passivos</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleSaveSnapshot} className="gap-2">
          <RefreshCw className="h-4 w-4" /> Salvar Snapshot
        </Button>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="border-0 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/20">
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total de Ativos</p>
                  <p className="text-xl font-bold text-emerald-500">{fmt(totalAssets)}</p>
                </div>
              </div>
              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                <div className="flex justify-between"><span>Contas</span><span>{fmt(accountAssets)}</span></div>
                <div className="flex justify-between"><span>Metas (saldo)</span><span>{fmt(goalAssets)}</span></div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="border-0 bg-gradient-to-br from-destructive/10 to-destructive/5">
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-destructive/20">
                  <TrendingDown className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total de Passivos</p>
                  <p className="text-xl font-bold text-destructive">{fmt(totalLiabilities)}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                <p>{liabilities.length} passivo{liabilities.length !== 1 ? 's' : ''} cadastrado{liabilities.length !== 1 ? 's' : ''}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className={`border-0 bg-gradient-to-br ${netWorth >= 0 ? 'from-primary/10 to-primary/5' : 'from-destructive/10 to-destructive/5'}`}>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${netWorth >= 0 ? 'bg-primary/20' : 'bg-destructive/20'}`}>
                  <DollarSign className={`h-5 w-5 ${netWorth >= 0 ? 'text-primary' : 'text-destructive'}`} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Patrimônio Líquido</p>
                  <p className={`text-xl font-bold ${netWorth >= 0 ? 'text-primary' : 'text-destructive'}`}>{fmt(netWorth)}</p>
                </div>
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                <p>{netWorth >= 0 ? '✅ Patrimônio positivo' : '⚠️ Patrimônio negativo'}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Chart */}
      {chartData.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> Evolução do Patrimônio</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" tickFormatter={v => fmt(v).replace('R$', '').trim()} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <ReferenceLine y={0} stroke="hsl(var(--border))" strokeDasharray="4 4" />
                  <Line type="monotone" dataKey="ativos" stroke="#10b981" strokeWidth={2} dot={false} name="Ativos" />
                  <Line type="monotone" dataKey="passivos" stroke="#ef4444" strokeWidth={2} dot={false} name="Passivos" />
                  <Line type="monotone" dataKey="patrimônio" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} name="Patrimônio" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Assets breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><PiggyBank className="h-4 w-4 text-emerald-500" /> Ativos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {accounts.filter(a => !a.archived && a.include_in_total).map(a => (
              <div key={a.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                  <span className="text-sm">{a.name}</span>
                  <span className="text-xs text-muted-foreground capitalize">{a.type}</span>
                </div>
                <span className={`text-sm font-semibold ${Number(a.balance) >= 0 ? 'text-emerald-500' : 'text-destructive'}`}>{fmt(Number(a.balance))}</span>
              </div>
            ))}
            {goals.filter(g => Number(g.current_amount) > 0).map(g => (
              <div key={g.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: g.color }} />
                  <span className="text-sm">{g.name}</span>
                  <span className="text-xs text-muted-foreground">Meta</span>
                </div>
                <span className="text-sm font-semibold text-emerald-500">{fmt(Number(g.current_amount))}</span>
              </div>
            ))}
            {accounts.filter(a => !a.archived && a.include_in_total).length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhuma conta cadastrada</p>
            )}
          </CardContent>
        </Card>

        {/* Liabilities */}
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2"><CreditCard className="h-4 w-4 text-destructive" /> Passivos</CardTitle>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-1 h-7 text-xs"><Plus className="h-3 w-3" /> Adicionar</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Novo Passivo</DialogTitle></DialogHeader>
                <div className="space-y-3 pt-2">
                  <div className="space-y-1">
                    <Label>Nome</Label>
                    <Input placeholder="Ex: Empréstimo pessoal" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Valor (R$)</Label>
                    <Input type="number" placeholder="0,00" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label>Categoria</Label>
                    <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      <option value="loan">Empréstimo</option>
                      <option value="credit_card">Cartão de crédito</option>
                      <option value="financing">Financiamento</option>
                      <option value="other">Outro</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Vencimento (opcional)</Label>
                    <Input type="date" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
                  </div>
                  <Button className="w-full" onClick={handleAdd}>Adicionar Passivo</Button>
                </div>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="space-y-2">
            {liabilities.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Nenhum passivo cadastrado</p>
            )}
            {liabilities.map(l => (
              <div key={l.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-destructive" />
                  <div>
                    <p className="text-sm">{l.name}</p>
                    {l.due_date && <p className="text-xs text-muted-foreground">Vence: {new Date(l.due_date + 'T00:00:00').toLocaleDateString('pt-BR')}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-destructive">{fmt(Number(l.amount))}</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteLiability.mutate(l.id)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

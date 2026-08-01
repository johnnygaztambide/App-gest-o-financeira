import { getErrorMessage } from '@/lib/network-error';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, CreditCard, ToggleLeft, ToggleRight, Calendar, DollarSign, Search, Sparkles, CheckCircle2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSubscriptions } from '@/features/planning/hooks/useSubscriptions';
import { useSubscriptionDetection } from '@/features/planning/hooks/useSubscriptionDetection';
import { useCategories } from '@/shared/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';

const FREQ_LABELS: Record<string, { label: string; multiplier: number }> = {
  monthly: { label: 'Mensal', multiplier: 1 },
  weekly: { label: 'Semanal', multiplier: 4.33 },
  yearly: { label: 'Anual', multiplier: 1 / 12 },
  quarterly: { label: 'Trimestral', multiplier: 1 / 3 },
};

const COLORS = ['#00FF7F', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4'];

export default function SubscriptionsPage() {
  const { subscriptions, isLoading, addSubscription, updateSubscription, deleteSubscription } = useSubscriptions();
  const { categories } = useCategories();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [showDetection, setShowDetection] = useState(false);
  const [form, setForm] = useState({ name: '', amount: '', frequency: 'monthly', next_billing_date: '', category_id: '', color: '#00FF7F', icon: 'credit-card', notes: '' });

  // Detection hook
  const { data: detectedSubs = [], isLoading: detecting } = useSubscriptionDetection(
    subscriptions.map(s => s.name)
  );
  const [dismissedDetections, setDismissedDetections] = useState<string[]>([]);
  const visibleDetections = detectedSubs.filter(d => !dismissedDetections.includes(d.name));

  // Filter states
  const [frequencyFilter, setFrequencyFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Filtered subscriptions
  const filteredSubscriptions = subscriptions.filter(s => {
    const matchFreq = frequencyFilter === 'all' || s.frequency === frequencyFilter;
    const matchStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && s.active) ||
      (statusFilter === 'inactive' && !s.active);
    const matchSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchFreq && matchStatus && matchSearch;
  });

  const activeSubscriptions = filteredSubscriptions.filter(s => s.active);
  const inactiveSubscriptions = filteredSubscriptions.filter(s => !s.active);

  const totalMonthly = activeSubscriptions.reduce((s, sub) => {
    const freq = FREQ_LABELS[sub.frequency] ?? FREQ_LABELS.monthly;
    return s + Number(sub.amount) * freq.multiplier;
  }, 0);
  const totalAnnual = totalMonthly * 12;

  const upcomingBillings = activeSubscriptions
    .filter(s => s.next_billing_date)
    .sort((a, b) => new Date(a.next_billing_date!).getTime() - new Date(b.next_billing_date!).getTime())
    .slice(0, 5);

  const handleAdd = async () => {
    if (!form.name || !form.amount) return;
    try {
      await addSubscription.mutateAsync({
        name: form.name, amount: Number(form.amount), frequency: form.frequency,
        next_billing_date: form.next_billing_date || null, category_id: form.category_id || null,
        active: true, color: form.color, icon: form.icon, notes: form.notes || null,
      });
      setForm({ name: '', amount: '', frequency: 'monthly', next_billing_date: '', category_id: '', color: '#00FF7F', icon: 'credit-card', notes: '' });
      setOpen(false);
      toast({ title: 'Assinatura adicionada' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  if (isLoading) return <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Assinaturas</h1>
          <p className="text-muted-foreground text-sm">Controle todos os seus serviços recorrentes</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowDetection(v => !v)}
            className="gap-2 rounded-2xl"
            disabled={detecting}
          >
            <Sparkles className="h-4 w-4 text-primary" />
            {detecting ? 'Detectando...' : `Detectar (${visibleDetections.length})`}
          </Button>
          <Button onClick={() => setOpen(true)} className="gap-2 rounded-2xl">
            <Plus className="h-4 w-4" /> Nova Assinatura
          </Button>
        </div>
      </motion.div>

      {/* Detection panel */}
      {showDetection && visibleDetections.length > 0 && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                Assinaturas detectadas automaticamente
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {visibleDetections.map(det => (
                <div key={det.name} className="flex items-center gap-3 p-2.5 rounded-xl bg-background/60">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{det.name}</p>
                      <Badge variant="outline" className={`text-xs ${det.confidence === 'high' ? 'text-income border-income/30' : 'text-amber-500 border-amber-500/30'}`}>
                        {det.confidence === 'high' ? 'Alta confiança' : 'Média confiança'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(det.amount)} · {det.frequency === 'monthly' ? 'Mensal' : det.frequency === 'weekly' ? 'Semanal' : det.frequency === 'quarterly' ? 'Trimestral' : 'Anual'} · {det.occurrences}x detectado
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      className="h-7 text-xs rounded-lg gap-1"
                      onClick={async () => {
                        await addSubscription.mutateAsync({
                          name: det.name,
                          amount: det.amount,
                          frequency: det.frequency,
                          next_billing_date: null,
                          category_id: null,
                          active: true,
                          color: '#00FF7F',
                          icon: 'credit-card',
                          notes: 'Detectado automaticamente',
                        });
                        setDismissedDetections(d => [...d, det.name]);
                        toast({ title: `"${det.name}" adicionada!` });
                      }}
                    >
                      <CheckCircle2 className="w-3 h-3" /> Adicionar
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 rounded-lg"
                      onClick={() => setDismissedDetections(d => [...d, det.name])}
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {showDetection && visibleDetections.length === 0 && !detecting && (
        <div className="text-center py-6 text-sm text-muted-foreground bg-muted/30 rounded-2xl">
          Nenhuma assinatura nova detectada nas suas transações.
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/20"><DollarSign className="h-5 w-5 text-primary" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Custo Mensal</p>
                <p className="text-xl font-bold text-primary">{formatCurrency(totalMonthly)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 bg-muted/40">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-muted"><Calendar className="h-5 w-5 text-muted-foreground" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Custo Anual</p>
                <p className="text-xl font-bold">{formatCurrency(totalAnnual)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 bg-muted/40">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-muted"><CreditCard className="h-5 w-5 text-muted-foreground" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Ativas</p>
                <p className="text-xl font-bold">{activeSubscriptions.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      {subscriptions.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar assinatura..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="max-w-xs pl-9"
            />
          </div>
          <Select value={frequencyFilter} onValueChange={setFrequencyFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Frequência" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas Frequências</SelectItem>
              <SelectItem value="monthly">Mensal</SelectItem>
              <SelectItem value="weekly">Semanal</SelectItem>
              <SelectItem value="quarterly">Trimestral</SelectItem>
              <SelectItem value="yearly">Anual</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="active">Ativas</SelectItem>
              <SelectItem value="inactive">Canceladas</SelectItem>
            </SelectContent>
          </Select>
          {(frequencyFilter !== 'all' || statusFilter !== 'all' || searchTerm) && (
            <Button variant="ghost" size="sm" onClick={() => {
              setFrequencyFilter('all');
              setStatusFilter('all');
              setSearchTerm('');
            }}>
              Limpar filtros
            </Button>
          )}
        </div>
      )}

      {/* Upcoming billings */}
      {upcomingBillings.length > 0 && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> Próximas cobranças</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {upcomingBillings.map(s => {
              const daysUntil = Math.ceil((new Date(s.next_billing_date! + 'T00:00:00').getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              return (
                <div key={s.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/40">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: s.color || '#00FF7F' }} />
                    <span className="text-sm">{s.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={daysUntil <= 3 ? 'destructive' : daysUntil <= 7 ? 'secondary' : 'outline'} className="text-xs">
                      {daysUntil <= 0 ? 'Hoje' : `em ${daysUntil}d`}
                    </Badge>
                    <span className="text-sm font-semibold">{formatCurrency(Number(s.amount))}</span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Subscriptions list */}
      <div className="space-y-2">
        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Ativas ({activeSubscriptions.length})</p>
        {activeSubscriptions.length === 0 && subscriptions.length === 0 && (
          <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
            <CreditCard className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhuma assinatura ativa. Adicione seus serviços para ter controle total.</p>
          </CardContent></Card>
        )}
        {activeSubscriptions.length === 0 && subscriptions.length > 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Nenhuma assinatura encontrada com os filtros selecionados.</p>
            <Button variant="link" onClick={() => { setFrequencyFilter('all'); setStatusFilter('all'); setSearchTerm(''); }}>
              Limpar filtros
            </Button>
          </div>
        )}
        {activeSubscriptions.map((s, i) => {
          const freq = FREQ_LABELS[s.frequency] ?? FREQ_LABELS.monthly;
          const monthly = Number(s.amount) * freq.multiplier;
          return (
            <motion.div key={s.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 bg-muted/40">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-black text-sm font-bold" style={{ background: s.color || '#00FF7F' }}>
                    {s.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{s.name}</p>
                      <Badge variant="outline" className="text-xs">{freq.label}</Badge>
                    </div>
                    <div className="flex gap-3 text-xs text-muted-foreground mt-0.5">
                      {s.next_billing_date && <span>Próx: {new Date(s.next_billing_date + 'T00:00:00').toLocaleDateString('pt-BR')}</span>}
                      <span>≈ {formatCurrency(monthly)}/mês</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <p className="font-bold">{formatCurrency(Number(s.amount))}</p>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => updateSubscription.mutate({ id: s.id, active: false })} title="Cancelar">
                      <ToggleRight className="h-4 w-4 text-primary" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteSubscription.mutate(s.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {inactiveSubscriptions.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Canceladas ({inactiveSubscriptions.length})</p>
          {inactiveSubscriptions.map(s => (
            <Card key={s.id} className="border-0 bg-muted/20 opacity-60">
              <CardContent className="p-3 flex items-center justify-between">
                <span className="text-sm line-through text-muted-foreground">{s.name}</span>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => updateSubscription.mutate({ id: s.id, active: true })}>
                    <ToggleLeft className="h-3.5 w-3.5" /> Reativar
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteSubscription.mutate(s.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova Assinatura</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="space-y-1"><Label>Nome do serviço</Label><Input placeholder="Ex: Netflix, Spotify..." value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Valor (R$)</Label><Input type="number" placeholder="29,90" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} /></div>
              <div className="space-y-1">
                <Label>Frequência</Label>
                <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}>
                  <option value="monthly">Mensal</option><option value="yearly">Anual</option>
                  <option value="quarterly">Trimestral</option><option value="weekly">Semanal</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Próxima cobrança</Label><Input type="date" value={form.next_billing_date} onChange={e => setForm(f => ({ ...f, next_billing_date: e.target.value }))} /></div>
              <div className="space-y-1">
                <Label>Categoria</Label>
                <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}>
                  <option value="">Sem categoria</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Cor</Label>
              <div className="flex gap-2 flex-wrap">
                {COLORS.map(c => (
                  <button key={c} className={`w-7 h-7 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-foreground scale-110' : ''}`} style={{ background: c }} onClick={() => setForm(f => ({ ...f, color: c }))} />
                ))}
              </div>
            </div>
            <Button className="w-full" onClick={handleAdd} disabled={addSubscription.isPending}>
              {addSubscription.isPending ? 'Salvando...' : 'Adicionar Assinatura'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

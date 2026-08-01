import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, TrendingDown, Calculator, Zap, Snowflake, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination, PaginationContent, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Progress } from '@/components/ui/progress';
import { useDebts } from '@/features/planning/hooks/useDebts';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';

type Method = 'snowball' | 'avalanche';

function computePlan(debts: any[], extra: number, method: Method) {
  if (!debts.length) return [];
  let items = debts.map(d => ({ ...d, balance: Number(d.balance), remaining: Number(d.balance), paid: false }));
  const sorted = [...items].sort((a, b) =>
    method === 'snowball' ? a.remaining - b.remaining : b.monthly_rate - a.monthly_rate
  );
  const months: { month: number; payments: Record<string, number>; totalInterest: number }[] = [];
  let month = 0;
  let totalInterest = 0;

  while (sorted.some(d => d.remaining > 0) && month < 360) {
    month++;
    let extraPool = extra;
    const payments: Record<string, number> = {};
    sorted.forEach(d => {
      if (d.remaining <= 0) return;
      const interest = d.remaining * (d.monthly_rate / 100);
      totalInterest += interest;
      d.remaining += interest;
      const pay = Math.min(d.minimum_payment, d.remaining);
      payments[d.id] = pay;
      d.remaining -= pay;
    });
    // Apply extra to first unpaid
    const target = sorted.find(d => d.remaining > 0);
    if (target && extraPool > 0) {
      const extra2 = Math.min(extraPool, target.remaining);
      payments[target.id] = (payments[target.id] || 0) + extra2;
      target.remaining -= extra2;
    }
    months.push({ month, payments, totalInterest });
    if (month === 1 || month % 6 === 0 || !sorted.some(d => d.remaining > 0)) continue;
  }
  return months;
}

export default function DebtsPage() {
  const { debts, isLoading, addDebt, deleteDebt } = useDebts();
  const { toast } = useToast();
  const [method, setMethod] = useState<Method>('snowball');
  const [extra, setExtra] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', balance: '', monthly_rate: '', minimum_payment: '', creditor: '', category: 'loan', color: '#EF4444' });

  // Filter states
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const CATEGORY_OPTIONS: Record<string, string> = {
    all: 'Todas',
    loan: 'Empréstimo',
    credit_card: 'Cartão de Crédito',
    financing: 'Financiamento',
    overdraft: 'Cheque Especial',
    other: 'Outro',
  };

  // Filtered debts
  const filteredDebts = useMemo(() => {
    return debts
      .filter(d => categoryFilter === 'all' || d.category === categoryFilter)
      .filter(d => {
        const term = searchTerm.toLowerCase()
        return d.name.toLowerCase().includes(term) ||
               (d.creditor && d.creditor.toLowerCase().includes(term))
      })
  }, [debts, categoryFilter, searchTerm]);

  const sortedDebts = useMemo(() => {
    return method === 'snowball'
      ? [...filteredDebts].sort((a, b) => Number(a.balance) - Number(b.balance))
      : [...filteredDebts].sort((a, b) => Number(b.monthly_rate) - Number(a.monthly_rate));
  }, [filteredDebts, method]);

  const totalPages = Math.ceil(sortedDebts.length / ITEMS_PER_PAGE);
  const paginatedDebts = useMemo(
    () => sortedDebts.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [sortedDebts, currentPage]
  );

  const totalDebt = filteredDebts.reduce((s, d) => s + Number(d.balance), 0);
  const totalMinimum = filteredDebts.reduce((s, d) => s + Number(d.minimum_payment), 0);

  const plan = useMemo(() => computePlan(filteredDebts, extra, method), [filteredDebts, extra, method]);
  const months = plan.length;
  const totalInterest = plan[plan.length - 1]?.totalInterest ?? 0;

  const planAvalanche = useMemo(() => computePlan(filteredDebts, extra, 'avalanche'), [filteredDebts, extra]);
  const planSnowball = useMemo(() => computePlan(filteredDebts, extra, 'snowball'), [filteredDebts, extra]);
  const interestSaved = Math.abs(planSnowball.at(-1)?.totalInterest - planAvalanche.at(-1)?.totalInterest || 0) ?? 0;

  const handleAdd = async () => {
    if (!form.name || !form.balance) return;
    try {
      await addDebt.mutateAsync({
        name: form.name, balance: Number(form.balance), monthly_rate: Number(form.monthly_rate),
        minimum_payment: Number(form.minimum_payment), creditor: form.creditor || null,
        category: form.category, color: form.color, notes: null,
      });
      setForm({ name: '', balance: '', monthly_rate: '', minimum_payment: '', creditor: '', category: 'loan', color: '#EF4444' });
      setOpen(false);
      toast({ title: 'Dívida adicionada' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  if (isLoading) return <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Planejamento de Dívidas</h1>
          <p className="text-muted-foreground text-sm">Snowball ou Avalanche — escolha o método e quite mais rápido</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 rounded-2xl"><Plus className="h-4 w-4" /> Nova Dívida</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Cadastrar Dívida</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1"><Label>Nome</Label><Input placeholder="Ex: Cartão Nubank" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Saldo devedor (R$)</Label><Input type="number" placeholder="5000" value={form.balance} onChange={e => setForm(f => ({ ...f, balance: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Taxa mensal (%)</Label><Input type="number" placeholder="2.5" step="0.1" value={form.monthly_rate} onChange={e => setForm(f => ({ ...f, monthly_rate: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Parcela mínima (R$)</Label><Input type="number" placeholder="200" value={form.minimum_payment} onChange={e => setForm(f => ({ ...f, minimum_payment: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Credor</Label><Input placeholder="Banco X" value={form.creditor} onChange={e => setForm(f => ({ ...f, creditor: e.target.value }))} /></div>
              </div>
              <div className="space-y-1">
                <Label>Categoria</Label>
                <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  <option value="loan">Empréstimo</option><option value="credit_card">Cartão de crédito</option>
                  <option value="financing">Financiamento</option><option value="overdraft">Cheque especial</option><option value="other">Outro</option>
                </select>
              </div>
              <Button className="w-full" onClick={handleAdd}>Adicionar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Filters: Category + Search */}
      {debts.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="bg-secondary border-0 rounded-xl sm:w-[220px]">
              <SelectValue placeholder="Categoria" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(CATEGORY_OPTIONS).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Buscar por nome ou credor..."
              className="pl-9 bg-secondary border-0 rounded-xl"
            />
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total em Dívidas', value: formatCurrency(totalDebt), color: 'text-destructive' },
          { label: 'Parcelas/mês', value: formatCurrency(totalMinimum), color: 'text-orange-500' },
          { label: 'Quitação em', value: months ? `${months} meses` : '—', color: 'text-primary' },
          { label: 'Total em juros', value: formatCurrency(totalInterest), color: 'text-muted-foreground' },
        ].map((c, i) => (
          <Card key={i} className="border-0 bg-muted/40">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <p className={`text-lg font-bold ${c.color}`}>{c.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Method selector */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button variant={method === 'snowball' ? 'default' : 'outline'} onClick={() => { setMethod('snowball'); setCurrentPage(1); }} className="gap-2">
              <Snowflake className="h-4 w-4" /> Snowball (menor saldo primeiro)
            </Button>
            <Button variant={method === 'avalanche' ? 'default' : 'outline'} onClick={() => { setMethod('avalanche'); setCurrentPage(1); }} className="gap-2">
              <Zap className="h-4 w-4" /> Avalanche (maior juros primeiro)
            </Button>
          </div>
          {interestSaved > 0 && (
            <div className="p-3 rounded-lg bg-primary/10 text-sm text-primary">
              💡 Avalanche economiza <strong>{formatCurrency(interestSaved)}</strong> em juros comparado ao Snowball
            </div>
          )}
          <div className="flex items-center gap-3">
            <Label className="whitespace-nowrap text-sm">Valor extra por mês (R$):</Label>
            <Input type="number" className="max-w-32" value={extra || ''} onChange={e => setExtra(Number(e.target.value))} placeholder="0" />
          </div>
        </CardContent>
      </Card>

      {/* Debts list */}
      <div className="space-y-3">
        {filteredDebts.length === 0 && debts.length === 0 && (
          <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
            <TrendingDown className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p>Nenhuma dívida cadastrada. Adicione sua primeira dívida para começar o plano de quitação.</p>
          </CardContent></Card>
        )}
        {filteredDebts.length === 0 && debts.length > 0 && (
          <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
            <p>Nenhuma dívida encontrada com os filtros selecionados.</p>
            <Button variant="outline" onClick={() => { setCategoryFilter('all'); setSearchTerm(''); }} className="mt-3">Limpar filtros</Button>
          </CardContent></Card>
        )}
        {paginatedDebts.map((d, i) => {
          const priority = (currentPage - 1) * ITEMS_PER_PAGE + i + 1;
          return (
            <motion.div key={d.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 bg-muted/40">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-bold text-destructive">#{priority}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold">{d.name}</p>
                          {d.creditor && <span className="text-xs text-muted-foreground">{d.creditor}</span>}
                          <Badge variant="outline" className="text-xs">{d.category}</Badge>
                        </div>
                        <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                          <span>Taxa: <strong className="text-foreground">{d.monthly_rate}% a.m.</strong></span>
                          <span>Mínimo: <strong className="text-foreground">{formatCurrency(Number(d.minimum_payment))}</strong></span>
                        </div>
                        <Progress value={0} className="h-1.5 mt-2" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <p className="text-lg font-bold text-destructive">{formatCurrency(Number(d.balance))}</p>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteDebt.mutate(d.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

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
    </div>
  );
}

import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, TrendingUp, Search, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useInvestments, INVESTMENT_TYPES } from '@/features/investments/hooks/useInvestments';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';

const TYPE_COLORS: Record<string, string> = {
  fixed_income: '#22C55E',
  variable: '#3B82F6',
  crypto: '#F59E0B',
  real_estate: '#8B5CF6',
  other: '#6B7280',
};

export default function InvestmentsPage() {
  const { investments, isLoading, addInvestment, updateInvestment, deleteInvestment, totalInvested, totalCurrent, totalProfit } = useInvestments();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [form, setForm] = useState({
    name: '', type: 'fixed_income' as any, invested_amount: '', current_amount: '',
    monthly_rate: '', purchase_date: new Date().toISOString().split('T')[0],
    maturity_date: '', color: '#3B82F6', icon: 'trending-up', notes: '',
  });

  const filteredInvestments = useMemo(() => {
    return investments.filter(inv => {
      const matchType = typeFilter === 'all' || inv.type === typeFilter;
      const matchSearch = inv.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchType && matchSearch;
    });
  }, [investments, typeFilter, searchTerm]);

  const handleAdd = async () => {
    if (!form.name || !form.invested_amount) return;
    try {
      await addInvestment.mutateAsync({
        name: form.name, type: form.type,
        invested_amount: Number(form.invested_amount),
        current_amount: Number(form.current_amount) || Number(form.invested_amount),
        monthly_rate: Number(form.monthly_rate) || 0,
        purchase_date: form.purchase_date,
        maturity_date: form.maturity_date || null,
        color: form.color, icon: form.icon, notes: form.notes || null,
      });
      setForm({ name: '', type: 'fixed_income', invested_amount: '', current_amount: '', monthly_rate: '', purchase_date: new Date().toISOString().split('T')[0], maturity_date: '', color: '#3B82F6', icon: 'trending-up', notes: '' });
      setOpen(false);
      toast({ title: 'Investimento adicionado' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleEdit = (inv: any) => {
    setEditing(inv);
    setForm({
      name: inv.name, type: inv.type, invested_amount: String(inv.invested_amount),
      current_amount: String(inv.current_amount), monthly_rate: String(inv.monthly_rate),
      purchase_date: inv.purchase_date?.split('T')[0] || '',
      maturity_date: inv.maturity_date?.split('T')[0] || '',
      color: inv.color, icon: inv.icon, notes: inv.notes || '',
    });
  };

  const handleUpdate = async () => {
    if (!editing || !form.name) return;
    try {
      await updateInvestment.mutateAsync({
        id: editing.id,
        name: form.name, type: form.type,
        invested_amount: Number(form.invested_amount),
        current_amount: Number(form.current_amount),
        monthly_rate: Number(form.monthly_rate),
        purchase_date: form.purchase_date,
        maturity_date: form.maturity_date || null,
        color: form.color, icon: form.icon, notes: form.notes || null,
      });
      setEditing(null);
      setOpen(false);
      toast({ title: 'Investimento atualizado' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este investimento?')) {
      deleteInvestment.mutate(id, {
        onSuccess: () => toast({ title: 'Investimento excluído' }),
      });
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
      {/* HEADER */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display">Investimentos</h1>
          <p className="text-muted-foreground text-sm">Acompanhe sua carteira de investimentos</p>
        </div>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setEditing(null); setForm({ name: '', type: 'fixed_income', invested_amount: '', current_amount: '', monthly_rate: '', purchase_date: new Date().toISOString().split('T')[0], maturity_date: '', color: '#3B82F6', icon: 'trending-up', notes: '' }); } }}>
          <DialogTrigger asChild>
            <Button className="gap-2 rounded-2xl"><Plus className="h-4 w-4" /> Novo Investimento</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editing ? 'Editar Investimento' : 'Novo Investimento'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              {/* Nome */}
              <div className="space-y-1"><Label>Nome</Label><Input placeholder="Ex: Tesouro IPCA 2029" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>

              {/* Tipo + Cor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Tipo</Label>
                  <Select value={form.type} onValueChange={(v: any) => setForm(f => ({ ...f, type: v, color: TYPE_COLORS[v] || '#3B82F6' }))}>
                    <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(INVESTMENT_TYPES).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Cor</Label>
                  <Input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="h-9 w-full p-1" />
                </div>
              </div>

              {/* Valores */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Valor Investido (R$)</Label><Input type="number" placeholder="10000" value={form.invested_amount} onChange={e => setForm(f => ({ ...f, invested_amount: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Valor Atual (R$)</Label><Input type="number" placeholder="10500" value={form.current_amount} onChange={e => setForm(f => ({ ...f, current_amount: e.target.value }))} /></div>
              </div>

              {/* Taxa + Datas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Taxa Mensal (%)</Label><Input type="number" placeholder="0.8" step="0.01" value={form.monthly_rate} onChange={e => setForm(f => ({ ...f, monthly_rate: e.target.value }))} /></div>
                <div className="space-y-1"><Label>Data Compra</Label><Input type="date" value={form.purchase_date} onChange={e => setForm(f => ({ ...f, purchase_date: e.target.value }))} /></div>
              </div>
              <div className="space-y-1"><Label>Data Vencimento (opcional)</Label><Input type="date" value={form.maturity_date} onChange={e => setForm(f => ({ ...f, maturity_date: e.target.value }))} /></div>

              {/* Notas */}
              <div className="space-y-1"><Label>Notas</Label><Textarea placeholder="Observações..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>

              <Button className="w-full" onClick={editing ? handleUpdate : handleAdd}>
                {editing ? 'Salvar Alterações' : 'Adicionar'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* LOADING */}
      {isLoading && <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>}

      {/* SUMMARY CARDS */}
      {!isLoading && investments.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border-0 bg-muted/40"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total Investido</p><p className="text-lg font-bold text-primary">{formatCurrency(totalInvested)}</p></CardContent></Card>
          <Card className="border-0 bg-muted/40"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Valor Atual</p><p className="text-lg font-bold text-blue-500">{formatCurrency(totalCurrent)}</p></CardContent></Card>
          <Card className="border-0 bg-muted/40"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Lucro/Perda</p><p className={`text-lg font-bold ${totalProfit >= 0 ? 'text-green-500' : 'text-red-500'}`}>{formatCurrency(totalProfit)}</p></CardContent></Card>
          <Card className="border-0 bg-muted/40"><CardContent className="p-4"><p className="text-xs text-muted-foreground">Qtd Investimentos</p><p className="text-lg font-bold">{investments.length}</p></CardContent></Card>
        </div>
      )}

      {/* FILTERS */}
      {!isLoading && investments.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="bg-secondary border-0 rounded-xl sm:w-[220px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Tipos</SelectItem>
              {Object.entries(INVESTMENT_TYPES).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Buscar investimento..." className="pl-9 bg-secondary border-0 rounded-xl" />
          </div>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && filteredInvestments.length === 0 && investments.length === 0 && (
        <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
          <TrendingUp className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="font-medium">Nenhum investimento cadastrado</p>
          <p className="text-sm mt-1">Adicione seu primeiro investimento para acompanhar sua carteira.</p>
        </CardContent></Card>
      )}
      {!isLoading && filteredInvestments.length === 0 && investments.length > 0 && (
        <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
          <p className="font-medium">Nenhum investimento encontrado</p>
          <Button variant="outline" onClick={() => { setTypeFilter('all'); setSearchTerm(''); }} className="mt-3">Limpar filtros</Button>
        </CardContent></Card>
      )}

      {/* INVESTMENTS GRID */}
      {!isLoading && filteredInvestments.map((inv, i) => {
        const profit = inv.current_amount - inv.invested_amount;
        const profitPct = inv.invested_amount > 0 ? ((profit / inv.invested_amount) * 100).toFixed(1) : '0';
        return (
          <motion.div key={inv.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
            <Card className="border-0 bg-muted/40">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: inv.color + '20' }}>
                      <TrendingUp className="h-5 w-5" style={{ color: inv.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold truncate">{inv.name}</p>
                        <Badge style={{ backgroundColor: inv.color + '20', borderColor: inv.color }} className="text-foreground" variant="outline">{INVESTMENT_TYPES[inv.type] || inv.type}</Badge>
                      </div>
                      <div className="flex gap-4 text-xs text-muted-foreground mt-1">
                        <span>Investido: <strong className="text-foreground">{formatCurrency(inv.invested_amount)}</strong></span>
                        <span>Atual: <strong className="text-foreground">{formatCurrency(inv.current_amount)}</strong></span>
                        <span>Taxa: <strong className="text-foreground">{inv.monthly_rate}% a.m.</strong></span>
                      </div>
                      {inv.maturity_date && (
                        <p className="text-xs text-muted-foreground mt-1">Vencimento: {new Date(inv.maturity_date).toLocaleDateString('pt-BR')}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 text-right">
                    <div>
                      <p className={`text-lg font-bold ${profit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {formatCurrency(inv.current_amount)}
                      </p>
                      <p className={`text-xs ${profit >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                        {profit >= 0 ? '+' : ''}{formatCurrency(profit)} ({profitPct}%)
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { handleEdit(inv); setOpen(true); }}>
                        <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(inv.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        );
      })}
    </div>
  );
}

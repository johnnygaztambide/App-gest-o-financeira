import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingCart, Plus, Trash2, CalendarClock, CheckCircle2, AlertTriangle, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { usePurchasePlans, PurchasePlan } from '@/hooks/usePurchasePlans';
import { useToast } from '@/hooks/use-toast';
import { differenceInMonths, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

function getPlanStatus(plan: PurchasePlan) {
  const today = new Date();
  const target = new Date(plan.target_date + 'T00:00:00');
  const monthsLeft = differenceInMonths(target, today);
  const remaining = Number(plan.total_amount) - Number(plan.saved_amount);
  const monthlyNeeded = monthsLeft > 0 ? remaining / monthsLeft : 0;
  const pct = Number(plan.total_amount) > 0 ? (Number(plan.saved_amount) / Number(plan.total_amount)) * 100 : 0;
  const isExpired = target < today;
  const isDone = pct >= 100;
  return { monthsLeft, monthlyNeeded, pct, isExpired, isDone, remaining };
}

export function PurchasePlannerTab() {
  const { plans, isLoading, addPlan, updatePlan, deletePlan } = usePurchasePlans();
  const { toast } = useToast();
  const [showSheet, setShowSheet] = useState(false);
  const [editing, setEditing] = useState<PurchasePlan | null>(null);
  const [form, setForm] = useState({ name: '', total_amount: '', saved_amount: '0', target_date: '', color: '#00FF7F', notes: '' });

  const defaultForm = { name: '', total_amount: '', saved_amount: '0', target_date: '', color: '#00FF7F', notes: '' };

  const handleSave = async () => {
    if (!form.name || !form.total_amount || !form.target_date) {
      toast({ title: 'Campos obrigatórios', description: 'Preencha nome, valor total e data alvo.', variant: 'destructive' });
      return;
    }
    if (Number(form.total_amount) <= 0) {
      toast({ title: 'Valor inválido', description: 'O valor total deve ser maior que zero.', variant: 'destructive' });
      return;
    }
    if (Number(form.saved_amount) > Number(form.total_amount)) {
      toast({ title: 'Valor inválido', description: 'O valor guardado não pode ser maior que o total.', variant: 'destructive' });
      return;
    }
    try {
      const payload = {
        name: form.name,
        total_amount: Number(form.total_amount),
        saved_amount: Number(form.saved_amount),
        target_date: form.target_date,
        category: 'general' as const,
        color: form.color,
        icon: 'shopping-cart',
        linked_reserve_id: null,
        notes: form.notes || null,
      };
      if (editing) {
        await updatePlan.mutateAsync({ id: editing.id, ...payload });
      } else {
        await addPlan.mutateAsync(payload);
      }
      setForm(defaultForm);
      setEditing(null);
      setShowSheet(false);
      toast({ title: editing ? 'Compra atualizada!' : 'Compra planejada!' });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro desconhecido';
      toast({ title: 'Erro', description: msg, variant: 'destructive' });
    }
  };

  const handleEdit = (plan: PurchasePlan) => {
    setEditing(plan);
    setForm({
      name: plan.name,
      total_amount: String(plan.total_amount),
      saved_amount: String(plan.saved_amount),
      target_date: plan.target_date,
      color: plan.color,
      notes: plan.notes || '',
    });
    setShowSheet(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta compra?')) {
      deletePlan.mutate(id);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setShowSheet(open);
    if (!open) {
      setEditing(null);
      setForm(defaultForm);
    }
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{plans.length} compra{plans.length !== 1 ? 's' : ''} planejada{plans.length !== 1 ? 's' : ''}</p>
        <Button size="sm" className="rounded-xl" onClick={() => handleOpenChange(true)}>
          <Plus className="w-4 h-4 mr-1" /> Nova Compra
        </Button>
      </div>

      {plans.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-3xl">🛍️</div>
          <h3 className="font-semibold mb-1">Nenhuma compra planejada</h3>
          <p className="text-sm text-muted-foreground mb-4">Registre compras grandes e saiba quanto poupar por mês</p>
          <Button className="rounded-xl" onClick={() => handleOpenChange(true)}><Plus className="w-4 h-4 mr-1.5" /> Planejar compra</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {plans.map(plan => {
            const { monthsLeft, monthlyNeeded, pct, isExpired, isDone } = getPlanStatus(plan);
            return (
              <motion.div key={plan.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: plan.color + '20' }}>
                      🛍️
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{plan.name}</h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <CalendarClock className="w-3 h-3" />
                        {format(new Date(plan.target_date + 'T00:00:00'), 'MMM yyyy', { locale: ptBR })}
                        {!isDone && !isExpired && ` · ${monthsLeft} mês${monthsLeft !== 1 ? 'es' : ''}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isDone && <CheckCircle2 className="w-4 h-4 text-income" />}
                    {isExpired && !isDone && <AlertTriangle className="w-4 h-4 text-expense" />}
                    <button onClick={() => handleEdit(plan)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDelete(plan.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <Progress value={Math.min(pct, 100)} className="h-2 mb-3" />

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <p className="text-xs text-muted-foreground">Guardado</p>
                    <p className="text-sm font-semibold text-income">{fmt(Number(plan.saved_amount))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total</p>
                    <p className="text-sm font-semibold">{fmt(Number(plan.total_amount))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {isDone ? 'Concluído!' : isExpired ? 'Prazo expirado' : 'Guardar/mês'}
                    </p>
                    <p className={`text-sm font-semibold ${isDone ? 'text-income' : isExpired ? 'text-expense' : ''}`}>
                      {isDone ? '🎉' : isExpired ? fmt(Number(plan.total_amount) - Number(plan.saved_amount)) : fmt(monthlyNeeded)}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <ResponsiveSheet open={showSheet} onOpenChange={handleOpenChange} title={editing ? 'Editar Compra' : 'Nova Compra Planejada'}>
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Viagem para Europa" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Valor Total (R$)</Label>
              <Input value={form.total_amount} onChange={e => setForm(f => ({ ...f, total_amount: e.target.value }))} type="number" placeholder="0,00" className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Já Guardado (R$)</Label>
              <Input value={form.saved_amount} onChange={e => setForm(f => ({ ...f, saved_amount: e.target.value }))} type="number" placeholder="0,00" className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Data Alvo</Label>
            <Input value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} type="date" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Cor</Label>
            <Input type="color" value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} className="mt-1 h-9 w-full p-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Notas</Label>
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Observações..." className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <Button onClick={handleSave} className="w-full rounded-xl" disabled={!form.name || !form.total_amount || !form.target_date}>
            {editing ? 'Salvar Alterações' : 'Salvar Compra'}
          </Button>
        </div>
      </ResponsiveSheet>
    </div>
  );
}

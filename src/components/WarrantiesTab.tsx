import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, ShieldAlert, ShieldX, Plus, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useWarranties, getWarrantyStatus, Warranty } from '@/hooks/useWarranties';
import { useToast } from '@/hooks/use-toast';
import { differenceInDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const STATUS_CONFIG = {
  valid: { label: 'Válida', icon: ShieldCheck, color: 'text-income', bg: 'bg-income/10' },
  expiring_soon: { label: 'Vencendo em breve', icon: ShieldAlert, color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  expired: { label: 'Vencida', icon: ShieldX, color: 'text-expense', bg: 'bg-expense/10' },
};

export function WarrantiesTab() {
  const { warranties, isLoading, addWarranty, deleteWarranty, expiringSoon, expired } = useWarranties();
  const { toast } = useToast();
  const [showSheet, setShowSheet] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'warranty' as 'warranty' | 'insurance', provider: '', amount: '', purchase_date: '', expiry_date: '', notes: '', color: '#00FF7F' });

  const handleSave = async () => {
    if (!form.name || !form.expiry_date) return;
    try {
      await addWarranty.mutateAsync({
        name: form.name,
        type: form.type,
        provider: form.provider || null,
        amount: Number(form.amount) || 0,
        purchase_date: form.purchase_date || null,
        expiry_date: form.expiry_date,
        notes: form.notes || null,
        color: form.color,
        linked_vault_id: null,
      });
      setForm({ name: '', type: 'warranty', provider: '', amount: '', purchase_date: '', expiry_date: '', notes: '', color: '#00FF7F' });
      setShowSheet(false);
      toast({ title: 'Garantia registrada!' });
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>;

  return (
    <div className="space-y-5">
      {(expiringSoon.length > 0 || expired.length > 0) && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl px-4 py-3 text-xs text-yellow-600 dark:text-yellow-400 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          {expired.length > 0 && `${expired.length} vencida${expired.length > 1 ? 's' : ''}`}
          {expired.length > 0 && expiringSoon.length > 0 && ', '}
          {expiringSoon.length > 0 && `${expiringSoon.length} vencendo em breve`}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{warranties.length} item{warranties.length !== 1 ? 's' : ''}</p>
        <Button size="sm" className="rounded-xl" onClick={() => setShowSheet(true)}>
          <Plus className="w-4 h-4 mr-1" /> Adicionar
        </Button>
      </div>

      {warranties.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-3xl">🛡️</div>
          <h3 className="font-semibold mb-1">Nenhuma garantia registrada</h3>
          <p className="text-sm text-muted-foreground mb-4">Registre garantias e seguros para não perder prazos importantes</p>
          <Button className="rounded-xl" onClick={() => setShowSheet(true)}><Plus className="w-4 h-4 mr-1.5" /> Adicionar</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {warranties.map(w => {
            const status = getWarrantyStatus(w.expiry_date);
            const cfg = STATUS_CONFIG[status];
            const Icon = cfg.icon;
            const daysLeft = differenceInDays(new Date(w.expiry_date), new Date());
            return (
              <motion.div key={w.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${cfg.bg}`}>
                      <Icon className={`w-4 h-4 ${cfg.color}`} />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{w.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {w.type === 'warranty' ? 'Garantia' : 'Seguro'}
                        {w.provider ? ` · ${w.provider}` : ''}
                        {Number(w.amount) > 0 ? ` · ${fmt(Number(w.amount))}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className={`text-xs font-medium ${cfg.color}`}>{cfg.label}</p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                        <Clock className="w-3 h-3" />
                        {status === 'expired' ? `Expirou há ${Math.abs(daysLeft)} dias` : `${daysLeft} dias restantes`}
                      </p>
                      <p className="text-xs text-muted-foreground">{format(new Date(w.expiry_date + 'T00:00:00'), 'dd/MM/yyyy')}</p>
                    </div>
                    <button onClick={() => deleteWarranty.mutate(w.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <ResponsiveSheet open={showSheet} onOpenChange={setShowSheet} title="Nova Garantia / Seguro">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Nome</Label>
            <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Notebook Dell" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Tipo</Label>
            <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v as any }))}>
              <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="warranty">Garantia de Produto</SelectItem>
                <SelectItem value="insurance">Seguro</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Fornecedor</Label>
              <Input value={form.provider} onChange={e => setForm(f => ({ ...f, provider: e.target.value }))} placeholder="Ex: Dell" className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Valor Pago (R$)</Label>
              <Input value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} type="number" placeholder="0,00" className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground">Data de Compra</Label>
              <Input value={form.purchase_date} onChange={e => setForm(f => ({ ...f, purchase_date: e.target.value }))} type="date" className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Data de Vencimento *</Label>
              <Input value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} type="date" className="mt-1 bg-secondary border-0 rounded-xl" />
            </div>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Notas</Label>
            <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Informações extras..." className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <Button onClick={handleSave} className="w-full rounded-xl" disabled={!form.name || !form.expiry_date}>
            Salvar
          </Button>
        </div>
      </ResponsiveSheet>
    </div>
  );
}

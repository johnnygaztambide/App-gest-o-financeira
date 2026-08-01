import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, CheckCircle, AlertTriangle, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useReconciliation } from '@/features/accounts/hooks/useReconciliation';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';

export default function ReconciliationPage() {
  const { sessions, isLoading, saveSession } = useReconciliation();
  const { accounts } = useAccounts();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [form, setForm] = useState({
    account_id: '', period_start: '', period_end: '',
    bank_balance: '', app_balance: '', notes: '',
  });

  const filteredSessions = useMemo(() => {
    if (!sessions) return [];
    return sessions.filter(s => {
      const acc = accounts.find(a => a.id === s.account_id);
      return acc?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             s.status.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [sessions, accounts, searchTerm]);

  const difference = Number(form.bank_balance) - Number(form.app_balance);

  const handleSave = async () => {
    if (!form.account_id || !form.period_start || !form.period_end || !form.bank_balance) {
      toast({ title: 'Campos obrigatórios', description: 'Preencha conta, período e saldo do banco.', variant: 'destructive' });
      return;
    }
    try {
      await saveSession.mutateAsync({
        account_id: form.account_id,
        period_start: form.period_start,
        period_end: form.period_end,
        bank_balance: Number(form.bank_balance),
        app_balance: Number(form.app_balance) || 0,
        difference,
        status: Math.abs(difference) < 0.01 ? 'completed' : 'pending',
        notes: form.notes || null,
      });
      setForm({ account_id: '', period_start: '', period_end: '', bank_balance: '', app_balance: '', notes: '' });
      setOpen(false);
      toast({ title: 'Reconciliação salva' });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Erro desconhecido';
      toast({ title: 'Erro', description: msg, variant: 'destructive' });
    }
  };

  if (isLoading) return <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}</div>;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      {/* HEADER */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display">Reconciliação Bancária</h1>
          <p className="text-muted-foreground text-sm">Compare o saldo do app com o saldo do banco</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 rounded-2xl"><Plus className="h-4 w-4" /> Nova Reconciliação</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Nova Reconciliação Bancária</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              {/* Conta */}
              <div className="space-y-1">
                <Label>Conta Bancária</Label>
                <Select value={form.account_id} onValueChange={v => {
                  setForm(f => ({ ...f, account_id: v }));
                  const acc = accounts.find(a => a.id === v);
                  if (acc) setForm(f => ({ ...f, app_balance: String(acc.balance || 0) }));
                }}>
                  <SelectTrigger><SelectValue placeholder="Selecione a conta" /></SelectTrigger>
                  <SelectContent>
                    {accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* Período */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Data Início</Label><Input type="date" value={form.period_start} onChange={e => setForm(f => ({ ...f, period_start: e.target.value }))} className="bg-secondary border-0 rounded-xl" /></div>
                <div className="space-y-1"><Label>Data Fim</Label><Input type="date" value={form.period_end} onChange={e => setForm(f => ({ ...f, period_end: e.target.value }))} className="bg-secondary border-0 rounded-xl" /></div>
              </div>

              {/* Saldos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1"><Label>Saldo do Banco (R$)</Label><Input type="number" placeholder="5000.00" value={form.bank_balance} onChange={e => setForm(f => ({ ...f, bank_balance: e.target.value }))} className="bg-secondary border-0 rounded-xl" /></div>
                <div className="space-y-1"><Label>Saldo do App (R$)</Label><Input type="number" placeholder="0" value={form.app_balance} onChange={e => setForm(f => ({ ...f, app_balance: e.target.value }))} className="bg-secondary border-0 rounded-xl" /></div>
              </div>

              {/* Diferença */}
              {form.bank_balance && (
                <div className={`p-3 rounded-lg ${Math.abs(difference) < 0.01 ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                  <div className="flex items-center gap-2">
                    {Math.abs(difference) < 0.01 ? <CheckCircle className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                    <span className="font-medium">Diferença: {formatCurrency(Math.abs(difference))}</span>
                    {Math.abs(difference) < 0.01 && <span className="text-sm">(Conferido ✓)</span>}
                  </div>
                </div>
              )}

              {/* Notas */}
              <div className="space-y-1"><Label>Notas (opcional)</Label><Textarea placeholder="Observações sobre discrepâncias..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>

              <Button className="w-full" onClick={handleSave}>Salvar Reconciliação</Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* SEARCH */}
      {sessions && sessions.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Buscar por conta ou status..." className="pl-9 bg-secondary border-0 rounded-xl" />
        </div>
      )}

      {/* EMPTY STATE */}
      {(!sessions || sessions.length === 0) && (
        <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
          <Scale className="h-10 w-10 mx-auto mb-2 opacity-30" />
          <p className="font-medium">Nenhuma reconciliação registrada</p>
          <p className="text-sm mt-1">Compare o saldo do app com o do banco para manter suas finanças em dia.</p>
        </CardContent></Card>
      )}

      {/* FILTERED EMPTY */}
      {filteredSessions.length === 0 && sessions && sessions.length > 0 && (
        <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
          <p>Nenhuma reconciliação encontrada.</p>
        </CardContent></Card>
      )}

      {/* SESSIONS LIST */}
      <div className="space-y-3">
        {filteredSessions?.map((s, i) => {
          const acc = accounts.find(a => a.id === s.account_id);
          const isMatch = Math.abs(s.difference) < 0.01;
          return (
            <motion.div key={s.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Card className="border-0 bg-muted/40">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isMatch ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                        {isMatch ? <CheckCircle className="h-5 w-5 text-green-500" /> : <AlertTriangle className="h-5 w-5 text-red-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold">{acc?.name || 'Conta removida'}</p>
                          <Badge variant={isMatch ? 'default' : 'destructive'} className="text-xs">
                            {isMatch ? 'Conferido' : 'Divergente'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(s.period_start).toLocaleDateString('pt-BR')} — {new Date(s.period_end).toLocaleDateString('pt-BR')}
                        </p>
                        <div className="flex gap-4 text-xs text-muted-foreground mt-2">
                          <span>Banco: <strong className="text-foreground">{formatCurrency(s.bank_balance)}</strong></span>
                          <span>App: <strong className="text-foreground">{formatCurrency(s.app_balance)}</strong></span>
                          <span>Dif: <strong className={isMatch ? 'text-green-500' : 'text-red-500'}>{formatCurrency(s.difference)}</strong></span>
                        </div>
                        {s.notes && <p className="text-xs text-muted-foreground mt-1 truncate">{s.notes}</p>}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

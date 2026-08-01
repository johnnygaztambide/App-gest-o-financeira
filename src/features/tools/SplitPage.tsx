import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Users, DollarSign, Share2, CheckCircle, ChevronRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useExpenseSplit, ExpenseGroup } from '@/hooks/useExpenseSplit';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/network-error';
import { formatCurrency } from '@/lib/format';

function computeBalances(members: string[], splits: any[]) {
  const balances: Record<string, number> = {};
  members.forEach(m => balances[m] = 0);

  splits.filter(s => !s.settled).forEach(s => {
    const share = Number(s.amount) / (s.participants.length || 1);
    s.participants.forEach((p: string) => {
      if (p !== s.paid_by) {
        balances[s.paid_by] = (balances[s.paid_by] || 0) + share;
        balances[p] = (balances[p] || 0) - share;
      }
    });
  });

  const debts: { from: string; to: string; amount: number }[] = [];
  const pos = Object.entries(balances).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const neg = Object.entries(balances).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);

  let i = 0, j = 0;
  while (i < pos.length && j < neg.length) {
    const [creditor, credit] = pos[i];
    const [debtor, debt] = neg[j];
    const amount = Math.min(credit, -debt);
    if (amount > 0.01) debts.push({ from: debtor, to: creditor, amount });
    pos[i][1] -= amount;
    neg[j][1] += amount;
    if (Math.abs(pos[i][1]) < 0.01) i++;
    if (Math.abs(neg[j][1]) < 0.01) j++;
  }
  return debts;
}

export default function SplitPage() {
  const { groups, splits, isLoading, isError, refetch, addGroup, deleteGroup, addSplit, deleteSplit, settleSplit } = useExpenseSplit();
  const { toast } = useToast();

  const [selectedGroup, setSelectedGroup] = useState<ExpenseGroup | null>(null);
  const [groupOpen, setGroupOpen] = useState(false);
  const [splitOpen, setSplitOpen] = useState(false);
  const [groupForm, setGroupForm] = useState({ name: '', members: '', color: '#3B82F6' });
  const [splitForm, setSplitForm] = useState({ description: '', amount: '', paid_by: '', participants: [] as string[] });

  const groupSplits = splits.filter(s => s.group_id === selectedGroup?.id);
  const balances = selectedGroup ? computeBalances(selectedGroup.members, groupSplits) : [];
  const total = groupSplits.reduce((s, sp) => s + Number(sp.amount), 0);

  const handleAddGroup = async () => {
    if (!groupForm.name || !groupForm.members) return;
    const members = groupForm.members.split(',').map(m => m.trim()).filter(Boolean);
    try {
      const g = await addGroup.mutateAsync({ name: groupForm.name, members, color: groupForm.color, description: null });
      setGroupForm({ name: '', members: '', color: '#3B82F6' });
      setGroupOpen(false);
      setSelectedGroup({ ...g, members: Array.isArray(g.members) ? g.members : members } as any);
      toast({ title: 'Grupo criado' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleAddSplit = async () => {
    if (!splitForm.description || !splitForm.amount || !splitForm.paid_by || !selectedGroup) return;
    try {
      await addSplit.mutateAsync({
        group_id: selectedGroup.id,
        description: splitForm.description,
        amount: Number(splitForm.amount),
        paid_by: splitForm.paid_by,
        participants: splitForm.participants.length ? splitForm.participants : selectedGroup.members,
        date: new Date().toISOString().split('T')[0],
        settled: false,
      });
      setSplitForm({ description: '', amount: '', paid_by: '', participants: [] });
      setSplitOpen(false);
      toast({ title: 'Despesa adicionada' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleShare = () => {
    if (!selectedGroup || !balances.length) return;
    const text = `💡 *Divisão: ${selectedGroup.name}*\n\n` +
      balances.map(b => `${b.from} deve pagar ${formatCurrency(b.amount)} para ${b.to}`).join('\n') +
      `\n\n📊 Total: ${formatCurrency(total)}`;
    navigator.clipboard.writeText(text);
    toast({ title: 'Resumo copiado', description: 'Cole no WhatsApp ou onde preferir.' });
  };

  if (isLoading) return <div className="p-6 space-y-4">{[1,2].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}</div>;

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar divisão de despesas.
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
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Divisão de Despesas</h1>
          <p className="text-muted-foreground text-sm">Divida contas com amigos e família sem complicação</p>
        </div>
        <Button onClick={() => setGroupOpen(true)} className="gap-2"><Plus className="h-4 w-4" /> Novo Grupo</Button>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Groups list */}
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Grupos</p>
          {groups.length === 0 && (
            <Card className="border-dashed"><CardContent className="p-6 text-center text-muted-foreground text-sm">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-30" />
              Crie um grupo para começar
            </CardContent></Card>
          )}
          {groups.map(g => (
            <Card key={g.id} className={`cursor-pointer transition-all border-0 ${selectedGroup?.id === g.id ? 'ring-2 ring-primary bg-primary/5' : 'bg-muted/40 hover:bg-muted/60'}`} onClick={() => setSelectedGroup(g)}>
              <CardContent className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: g.color || '#3B82F6' }} />
                  <div>
                    <p className="text-sm font-medium">{g.name}</p>
                    <p className="text-xs text-muted-foreground">{g.members.length} pessoas</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); deleteGroup.mutate(g.id); if (selectedGroup?.id === g.id) setSelectedGroup(null); }}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Group detail */}
        <div className="md:col-span-2 space-y-4">
          {!selectedGroup ? (
            <Card className="h-full flex items-center justify-center border-dashed min-h-48">
              <p className="text-muted-foreground text-sm">Selecione um grupo para ver os detalhes</p>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-semibold">{selectedGroup.name}</h2>
                  <div className="flex gap-1 flex-wrap mt-1">
                    {selectedGroup.members.map(m => <Badge key={m} variant="secondary" className="text-xs">{m}</Badge>)}
                  </div>
                </div>
                <div className="flex gap-2">
                  {balances.length > 0 && <Button variant="outline" size="sm" onClick={handleShare} className="gap-2"><Share2 className="h-3.5 w-3.5" /> Compartilhar</Button>}
                  <Button size="sm" onClick={() => setSplitOpen(true)} className="gap-2"><Plus className="h-3.5 w-3.5" /> Despesa</Button>
                </div>
              </div>

              {/* Balances */}
              {balances.length > 0 && (
                <Card className="bg-primary/5 border-primary/20">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">Quem paga quem</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {balances.map((b, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <span className="font-medium text-destructive">{b.from}</span>
                        <span className="text-muted-foreground">deve</span>
                        <span className="font-bold text-primary">{formatCurrency(b.amount)}</span>
                        <span className="text-muted-foreground">para</span>
                        <span className="font-medium text-emerald-500">{b.to}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Splits list */}
              <div className="space-y-2">
                {groupSplits.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhuma despesa adicionada</p>}
                {groupSplits.map(s => (
                  <Card key={s.id} className={`border-0 ${s.settled ? 'opacity-50' : 'bg-muted/40'}`}>
                    <CardContent className="p-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{s.description}</p>
                        <p className="text-xs text-muted-foreground">Pago por <strong>{s.paid_by}</strong> · {new Date(s.date + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{formatCurrency(Number(s.amount))}</span>
                        {!s.settled && (
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={async () => {
                            try {
                              await settleSplit.mutateAsync(s.id);
                              toast({ title: 'Despesa liquidada!', description: 'O pagamento foi confirmado.' });
                            } catch (e: unknown) {
                              toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
                            }
                          }}>
                            <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => deleteSplit.mutate(s.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create group dialog */}
      <Dialog open={groupOpen} onOpenChange={setGroupOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo Grupo de Divisão</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="space-y-1"><Label>Nome do grupo</Label><Input placeholder="Ex: Viagem para Gramado" value={groupForm.name} onChange={e => setGroupForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Participantes (separados por vírgula)</Label><Input placeholder="João, Maria, Pedro" value={groupForm.members} onChange={e => setGroupForm(f => ({ ...f, members: e.target.value }))} /></div>
            <Button className="w-full" onClick={handleAddGroup} disabled={addGroup.isPending}>
              {addGroup.isPending ? 'Criando...' : 'Criar Grupo'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add split dialog */}
      <Dialog open={splitOpen} onOpenChange={setSplitOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar Despesa</DialogTitle></DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="space-y-1"><Label>Descrição</Label><Input placeholder="Ex: Jantar no restaurante" value={splitForm.description} onChange={e => setSplitForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Valor (R$)</Label><Input type="number" placeholder="150,00" value={splitForm.amount} onChange={e => setSplitForm(f => ({ ...f, amount: e.target.value }))} /></div>
            <div className="space-y-1">
              <Label>Quem pagou</Label>
              <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={splitForm.paid_by} onChange={e => setSplitForm(f => ({ ...f, paid_by: e.target.value }))}>
                <option value="">Selecionar...</option>
                {selectedGroup?.members.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <Button className="w-full" onClick={handleAddSplit} disabled={addSplit.isPending}>
              {addSplit.isPending ? 'Adicionando...' : 'Adicionar Despesa'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

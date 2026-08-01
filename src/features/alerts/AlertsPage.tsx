import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, Bell, BellOff, Zap, TrendingDown, DollarSign, Target, Search, Filter, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSmartAlerts } from '@/shared/hooks/useSmartAlerts';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useToast } from '@/hooks/use-toast';
import { getErrorMessage } from '@/lib/network-error';
import { formatCurrency } from '@/lib/format';

const ALERT_TYPES = [
  { value: 'budget_threshold', label: 'Orçamento atingido (%)', icon: TrendingDown, description: 'Alerta quando uma categoria atinge % do orçamento' },
  { value: 'account_balance', label: 'Saldo mínimo de conta', icon: DollarSign, description: 'Alerta quando o saldo cai abaixo de um valor' },
  { value: 'large_transaction', label: 'Transação acima de valor', icon: Zap, description: 'Alerta ao lançar transação acima de X reais' },
  { value: 'goal_no_deposit', label: 'Meta sem aporte', icon: Target, description: 'Alerta quando meta não recebe aporte no mês' },
];

export default function AlertsPage() {
  const { alerts, isLoading, isError, refetch, addAlert, updateAlert, deleteAlert } = useSmartAlerts();
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState('budget_threshold');
  const [form, setForm] = useState({ name: '', threshold: '', category_id: '', account_id: '' });

  // Filter states
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Filtered alerts
  const filteredAlerts = alerts.filter(a => {
    if (filterType !== 'all' && a.type !== filterType) return false;
    if (filterStatus === 'enabled' && !a.enabled) return false;
    if (filterStatus === 'disabled' && a.enabled) return false;
    return true;
  });

  const handleAdd = async () => {
    if (!form.name) return;
    const config: Record<string, any> = {};
    if (selectedType === 'budget_threshold') { config.threshold = Number(form.threshold); config.category_id = form.category_id; }
    if (selectedType === 'account_balance') { config.min_balance = Number(form.threshold); config.account_id = form.account_id; }
    if (selectedType === 'large_transaction') { config.amount = Number(form.threshold); }
    if (selectedType === 'goal_no_deposit') { config.days = Number(form.threshold) || 30; }

    try {
      await addAlert.mutateAsync({ name: form.name, type: selectedType, config, enabled: true });
      setForm({ name: '', threshold: '', category_id: '', account_id: '' });
      setOpen(false);
      toast({ title: 'Alerta criado' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const getAlertDescription = (alert: any) => {
    const t = alert.config;
    if (alert.type === 'budget_threshold') {
      const cat = categories.find(c => c.id === t.category_id);
      return `Avisa quando ${cat?.name || 'categoria'} atingir ${t.threshold}% do orçamento`;
    }
    if (alert.type === 'account_balance') {
      const acc = accounts.find(a => a.id === t.account_id);
      return `Avisa quando ${acc?.name || 'conta'} cair abaixo de ${formatCurrency(t.min_balance || 0)}`;
    }
    if (alert.type === 'large_transaction') return `Avisa ao lançar transação acima de ${formatCurrency(t.amount || 0)}`;
    if (alert.type === 'goal_no_deposit') return `Avisa quando meta não receber aporte em ${t.days || 30} dias`;
    return '';
  };

  const getTypeInfo = (type: string) => ALERT_TYPES.find(t => t.value === type);

  if (isLoading) return <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>;

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar seus alertas.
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
    <div className="p-4 md:p-6 space-y-6 max-w-3xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">Alertas Inteligentes</h1>
          <p className="text-muted-foreground text-sm">Configure notificações personalizadas para sua vida financeira</p>
        </div>
        <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="h-4 w-4" /> Novo Alerta</Button>
      </motion.div>

      {/* Alert types reference */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {ALERT_TYPES.map(t => (
          <Card key={t.value} className="border-0 bg-muted/40">
            <CardContent className="p-3 flex flex-col items-center text-center gap-2">
              <t.icon className="h-5 w-5 text-primary" />
              <p className="text-xs font-medium">{t.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filtros */}
      {alerts.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4">
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Tipos</SelectItem>
              <SelectItem value="budget_threshold">Orçamento</SelectItem>
              <SelectItem value="account_balance">Saldo Conta</SelectItem>
              <SelectItem value="large_transaction">Transação Grande</SelectItem>
              <SelectItem value="goal_no_deposit">Meta sem Aporte</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="enabled">Ativos</SelectItem>
              <SelectItem value="disabled">Inativos</SelectItem>
            </SelectContent>
          </Select>
          {(filterType !== 'all' || filterStatus !== 'all') && (
            <Button variant="ghost" size="sm" onClick={() => {
              setFilterType('all');
              setFilterStatus('all');
            }}>
              Limpar filtros
            </Button>
          )}
        </div>
      )}

      {/* Active alerts */}
      <div className="space-y-3">
        <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">Meus Alertas ({filteredAlerts.length})</p>
        {alerts.length === 0 && (
          <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground">
            <Bell className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhum alerta configurado. Crie alertas para ficar no controle das suas finanças.</p>
          </CardContent></Card>
        )}
        {filteredAlerts.length === 0 && alerts.length > 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>Nenhum alerta encontrado com os filtros selecionados.</p>
            <Button variant="link" onClick={() => { setFilterType('all'); setFilterStatus('all'); }}>
              Limpar filtros
            </Button>
          </div>
        )}
        {filteredAlerts.map((alert, i) => {
          const typeInfo = getTypeInfo(alert.type);
          const Icon = typeInfo?.icon ?? Bell;
          return (
            <motion.div key={alert.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="border-0 bg-muted/40">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={`p-2 rounded-xl ${alert.enabled ? 'bg-primary/10' : 'bg-muted'}`}>
                    <Icon className={`h-4 w-4 ${alert.enabled ? 'text-primary' : 'text-muted-foreground'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-sm">{alert.name}</p>
                      <Badge variant="outline" className="text-xs">{typeInfo?.label}</Badge>
                      {!alert.enabled && <Badge variant="secondary" className="text-xs">Inativo</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{getAlertDescription(alert)}</p>
                    {alert.last_triggered_at && (
                      <p className="text-xs text-muted-foreground">Último disparo: {new Date(alert.last_triggered_at).toLocaleDateString('pt-BR')}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Switch checked={alert.enabled} onCheckedChange={async (v) => {
                      try {
                        await updateAlert.mutateAsync({ id: alert.id, enabled: v });
                        toast({ title: v ? 'Alerta ativado' : 'Alerta desativado' });
                      } catch (e: unknown) {
                        toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
                      }
                    }} />
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => deleteAlert.mutate(alert.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Create dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Criar Alerta Inteligente</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1"><Label>Nome do alerta</Label><Input placeholder="Ex: Alimentação próxima do limite" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-2">
              <Label>Tipo de alerta</Label>
              <div className="grid grid-cols-1 gap-2">
                {ALERT_TYPES.map(t => (
                  <button key={t.value} onClick={() => setSelectedType(t.value)} className={`p-3 rounded-xl border text-left transition-all ${selectedType === t.value ? 'border-primary bg-primary/10' : 'border-border bg-muted/40 hover:bg-muted/60'}`}>
                    <div className="flex items-center gap-2">
                      <t.icon className="h-4 w-4 text-primary flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{t.label}</p>
                        <p className="text-xs text-muted-foreground">{t.description}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {selectedType === 'budget_threshold' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Categoria</Label>
                  <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={form.category_id} onChange={e => setForm(f => ({ ...f, category_id: e.target.value }))}>
                    <option value="">Todas as categorias</option>
                    {categories.filter(c => c.type === 'expense').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1"><Label>Alertar ao atingir (% do orçamento)</Label><Input type="number" placeholder="80" value={form.threshold} onChange={e => setForm(f => ({ ...f, threshold: e.target.value }))} /></div>
              </div>
            )}
            {selectedType === 'account_balance' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label>Conta</Label>
                  <select className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm" value={form.account_id} onChange={e => setForm(f => ({ ...f, account_id: e.target.value }))}>
                    <option value="">Selecionar conta</option>
                    {accounts.filter(a => !a.archived).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1"><Label>Saldo mínimo (R$)</Label><Input type="number" placeholder="500" value={form.threshold} onChange={e => setForm(f => ({ ...f, threshold: e.target.value }))} /></div>
              </div>
            )}
            {selectedType === 'large_transaction' && (
              <div className="space-y-1"><Label>Valor mínimo para alertar (R$)</Label><Input type="number" placeholder="500" value={form.threshold} onChange={e => setForm(f => ({ ...f, threshold: e.target.value }))} /></div>
            )}
            {selectedType === 'goal_no_deposit' && (
              <div className="space-y-1"><Label>Alertar após quantos dias sem aporte</Label><Input type="number" placeholder="30" value={form.threshold} onChange={e => setForm(f => ({ ...f, threshold: e.target.value }))} /></div>
            )}
            <Button className="w-full" onClick={handleAdd} disabled={addAlert.isPending}>
              {addAlert.isPending ? 'Criando...' : 'Criar Alerta'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

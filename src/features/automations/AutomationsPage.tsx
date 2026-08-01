import { useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, Plus, Trash2, Power, Clock, ChevronRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAutomations, Automation } from '@/hooks/useAutomations';
import { useReserves } from '@/features/planning/hooks/useReserves';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCategories } from '@/shared/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { getErrorMessage } from '@/lib/network-error';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Json } from '@/integrations/supabase/types';

const TRIGGER_LABELS: Record<string, string> = {
  day_of_month: 'Todo dia do mês',
  day_of_week: 'Todo dia da semana',
  balance_below: 'Quando saldo cair abaixo de',
  monthly: 'Todo mês',
};

const ACTION_LABELS: Record<string, string> = {
  reserve_transfer: 'Transferir para reserva',
  notification: 'Lembrete / Alerta',
  create_transaction: 'Criar transação automática',
  balance_below: 'Alertar saldo baixo',
};

const DAYS_OF_WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

type WizardStep = 'trigger' | 'action' | 'confirm';

function AutomationCard({ automation, onToggle, onDelete }: { automation: Automation; onToggle: () => void; onDelete: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`bg-card border rounded-2xl p-5 transition-all ${automation.enabled ? 'border-border' : 'border-border/30 opacity-60'}`}>
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${automation.enabled ? 'bg-primary/10' : 'bg-muted'}`}>
          <Zap className={`w-5 h-5 ${automation.enabled ? 'text-primary' : 'text-muted-foreground'}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-foreground truncate">{automation.name}</h3>
            <Switch checked={automation.enabled} onCheckedChange={onToggle} />
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            <span className="font-medium">{TRIGGER_LABELS[automation.trigger_type]}</span> {automation.trigger_value}
          </p>
          <p className="text-xs text-muted-foreground">{ACTION_LABELS[automation.action_type]}</p>
          {automation.last_run_at && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
              <Clock className="w-3 h-3" />
              Última execução: {format(new Date(automation.last_run_at), "d 'de' MMM", { locale: ptBR })}
            </div>
          )}
        </div>
        <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors flex-shrink-0">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}

export default function AutomationsPage() {
  const { automations, isLoading, isError, refetch, addAutomation, deleteAutomation, toggleAutomation } = useAutomations();
  const { reserves } = useReserves();
  const { accounts } = useAccounts();
  const { categories } = useCategories();
  const { toast } = useToast();

  const [showWizard, setShowWizard] = useState(false);
  const [step, setStep] = useState<WizardStep>('trigger');
  const [name, setName] = useState('');
  const [triggerType, setTriggerType] = useState('monthly');
  const [triggerValue, setTriggerValue] = useState('1');
  const [actionType, setActionType] = useState('notification');
  const [actionConfig, setActionConfig] = useState<Record<string, string>>({});

  const resetWizard = () => {
    setStep('trigger'); setName(''); setTriggerType('monthly'); setTriggerValue('1');
    setActionType('notification'); setActionConfig({});
  };

  const handleCreate = async () => {
    if (!name) return;
    try {
      await addAutomation.mutateAsync({
        name,
        trigger_type: triggerType,
        trigger_value: triggerValue,
        action_type: actionType,
        action_config: actionConfig as unknown as Json,
        enabled: true,
      });
      toast({ title: 'Automação criada!' });
      setShowWizard(false);
      resetWizard();
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const activeCount = automations.filter(a => a.enabled).length;

  if (isLoading) return <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>;

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar suas automações.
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2"><Zap className="w-6 h-6 text-primary" /> Central de Automações</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure regras automáticas para sua vida financeira</p>
        </div>
        <Button onClick={() => { resetWizard(); setShowWizard(true); }} size="sm" className="rounded-2xl"><Plus className="w-4 h-4 mr-1.5" /> Nova Automação</Button>
      </div>

      {automations.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
          <Power className="w-5 h-5 text-primary" />
          <div>
            <p className="text-sm font-medium text-foreground">{activeCount} automações ativas</p>
            <p className="text-xs text-muted-foreground">{automations.length - activeCount} pausadas</p>
          </div>
        </div>
      )}

      {automations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-3xl">⚡</div>
          <h3 className="font-semibold text-foreground mb-1">Nenhuma automação ainda</h3>
          <p className="text-sm text-muted-foreground mb-4">Crie regras automáticas para transferências, lembretes e mais</p>
          <Button onClick={() => { resetWizard(); setShowWizard(true); }} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Criar Automação</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {automations.map(a => (
            <AutomationCard key={a.id} automation={a}
              onToggle={async () => {
                try {
                  await toggleAutomation.mutateAsync({ id: a.id, enabled: !a.enabled });
                  toast({ title: a.enabled ? 'Automação desativada' : 'Automação ativada', description: a.enabled ? 'A automação foi pausada.' : 'A automação está ativa.' });
                } catch (e: unknown) {
                  toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' });
                }
              }}
              onDelete={async () => { await deleteAutomation.mutateAsync(a.id); toast({ title: 'Automação excluída' }); }}
            />
          ))}
        </div>
      )}

      {/* Wizard Sheet */}
      <ResponsiveSheet open={showWizard} onOpenChange={v => { if (!v) { setShowWizard(false); resetWizard(); } }} title="Nova Automação" subtitle={`Passo ${step === 'trigger' ? 1 : step === 'action' ? 2 : 3} de 3`} maxWidth="max-w-lg">
        <div className="space-y-4">
          {/* Step indicator */}
          <div className="flex gap-2">
            {(['trigger', 'action', 'confirm'] as const).map((s, i) => (
              <div key={s} className={`flex-1 h-1.5 rounded-full transition-all ${step === s || (i === 0 && (step === 'action' || step === 'confirm')) || (i === 1 && step === 'confirm') ? 'bg-primary' : 'bg-muted'}`} />
            ))}
          </div>

          {step === 'trigger' && (
            <>
              <p className="text-sm font-medium text-foreground">Quando deve acontecer?</p>
              <div>
                <Label className="text-xs text-muted-foreground">Nome da automação</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ex: Aporte mensal na reserva" className="mt-1 bg-secondary border-0 rounded-xl" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Gatilho</Label>
                <Select value={triggerType} onValueChange={setTriggerType}>
                  <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="day_of_month">Todo dia X do mês</SelectItem>
                    <SelectItem value="day_of_week">Todo dia da semana</SelectItem>
                    <SelectItem value="monthly">Uma vez por mês</SelectItem>
                    <SelectItem value="balance_below">Quando saldo cair abaixo de</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {triggerType === 'day_of_month' && (
                <Input type="number" min="1" max="31" value={triggerValue} onChange={e => setTriggerValue(e.target.value)} placeholder="Dia do mês (1-31)" className="bg-secondary border-0 rounded-xl" />
              )}
              {triggerType === 'day_of_week' && (
                <Select value={triggerValue} onValueChange={setTriggerValue}>
                  <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>{DAYS_OF_WEEK.map((d, i) => <SelectItem key={i} value={String(i)}>{d}</SelectItem>)}</SelectContent>
                </Select>
              )}
              {triggerType === 'balance_below' && (
                <>
                  <div className="space-y-1">
                    <Label>Conta</Label>
                    <Select value={actionConfig.account_id || ''} onValueChange={v => setActionConfig(c => ({ ...c, account_id: v }))}>
                      <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue placeholder="Selecione a conta" /></SelectTrigger>
                      <SelectContent>
                        {accounts.map(a => (
                          <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Valor mínimo (R$)</Label>
                    <Input type="number" value={actionConfig.threshold || ''} onChange={e => setActionConfig(c => ({ ...c, threshold: Number(e.target.value) }))} placeholder="100" className="bg-secondary border-0 rounded-xl" />
                  </div>
                </>
              )}
              <Button onClick={() => setStep('action')} className="w-full rounded-xl" disabled={!name}>Próximo <ChevronRight className="w-4 h-4 ml-1" /></Button>
            </>
          )}

          {step === 'action' && (
            <>
              <p className="text-sm font-medium text-foreground">O que deve acontecer?</p>
              <div>
                <Label className="text-xs text-muted-foreground">Ação</Label>
                <Select value={actionType} onValueChange={(v) => { setActionType(v); setActionConfig({}); }}>
                  <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="notification">Lembrete / Alerta</SelectItem>
                    <SelectItem value="reserve_transfer">Transferir para reserva</SelectItem>
                    <SelectItem value="create_transaction">Criar transação automática</SelectItem>
                    <SelectItem value="balance_below">Alertar saldo baixo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {actionType === 'notification' && (
                <>
                  <Input value={actionConfig.title || ''} onChange={e => setActionConfig(c => ({ ...c, title: e.target.value }))} placeholder="Título (opcional)" className="bg-secondary border-0 rounded-xl" />
                  <Input value={actionConfig.message || ''} onChange={e => setActionConfig(c => ({ ...c, message: e.target.value }))} placeholder="Mensagem do lembrete..." className="bg-secondary border-0 rounded-xl" />
                </>
              )}
              {actionType === 'reserve_transfer' && (
                <>
                  <Select value={actionConfig.reserve_id || ''} onValueChange={v => setActionConfig(c => ({ ...c, reserve_id: v }))}>
                    <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue placeholder="Reserva de destino" /></SelectTrigger>
                    <SelectContent>{reserves.map(r => <SelectItem key={r.id} value={r.id}>{r.icon} {r.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={actionConfig.account_id || ''} onValueChange={v => setActionConfig(c => ({ ...c, account_id: v }))}>
                    <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue placeholder="Conta de origem" /></SelectTrigger>
                    <SelectContent>{accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="number" value={actionConfig.amount || ''} onChange={e => setActionConfig(c => ({ ...c, amount: e.target.value }))} placeholder="Valor (R$)" className="bg-secondary border-0 rounded-xl" />
                </>
              )}
              {actionType === 'create_transaction' && (
                <>
                  <div className="space-y-1">
                    <Label>Tipo</Label>
                    <Select value={actionConfig.type || ''} onValueChange={v => setActionConfig(c => ({ ...c, type: v }))}>
                      <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue placeholder="Tipo de transação" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="expense">Despesa</SelectItem>
                        <SelectItem value="income">Receita</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Input value={actionConfig.description || ''} onChange={e => setActionConfig(c => ({ ...c, description: e.target.value }))} placeholder="Descrição da transação" className="bg-secondary border-0 rounded-xl" />
                  <Input type="number" value={actionConfig.amount || ''} onChange={e => setActionConfig(c => ({ ...c, amount: e.target.value }))} placeholder="Valor (R$)" className="bg-secondary border-0 rounded-xl" />
                  <div className="space-y-1">
                    <Label>Categoria (opcional)</Label>
                    <Select value={actionConfig.category_id || ''} onValueChange={v => setActionConfig(c => ({ ...c, category_id: v }))}>
                      <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue placeholder="Categoria" /></SelectTrigger>
                      <SelectContent>
                        {categories.filter(c => c.type === 'expense').map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
              {actionType === 'balance_below' && (
                <div className="space-y-1">
                  <Label>Mensagem (opcional)</Label>
                  <Input value={actionConfig.message || ''} onChange={e => setActionConfig(c => ({ ...c, message: e.target.value }))} placeholder="Seu saldo está baixo!" className="bg-secondary border-0 rounded-xl" />
                </div>
              )}
              <div className="flex gap-2">
                <Button onClick={() => setStep('trigger')} variant="outline" className="flex-1 rounded-xl">Voltar</Button>
                <Button onClick={() => setStep('confirm')} className="flex-1 rounded-xl">Próximo <ChevronRight className="w-4 h-4 ml-1" /></Button>
              </div>
            </>
          )}

          {step === 'confirm' && (
            <>
              <p className="text-sm font-medium text-foreground">Confirmar automação</p>
              <div className="bg-secondary rounded-2xl p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Nome</span><span className="font-medium">{name}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Gatilho</span><span className="font-medium">{TRIGGER_LABELS[triggerType]}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Ação</span><span className="font-medium">{ACTION_LABELS[actionType]}</span></div>
              </div>
              <p className="text-xs text-muted-foreground">⚠️ As automações são registradas e executadas manualmente. Suporte a execução automática via agendamento em breve.</p>
              <div className="flex gap-2">
                <Button onClick={() => setStep('action')} variant="outline" className="flex-1 rounded-xl">Voltar</Button>
                <Button onClick={handleCreate} className="flex-1 rounded-xl" disabled={addAutomation.isPending}>
                {addAutomation.isPending ? 'Criando...' : 'Criar Automação'}
              </Button>
              </div>
            </>
          )}
        </div>
      </ResponsiveSheet>
    </div>
  );
}

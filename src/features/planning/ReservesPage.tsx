import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo } from 'react';
import { IconPicker, renderIcon } from '@/shared/components/IconPicker';
import { motion, AnimatePresence } from 'framer-motion';
import { PiggyBank, Plus, Trash2, TrendingUp, ArrowDownCircle, ArrowUpCircle, Settings, Target, ChevronRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination, PaginationContent, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { useReserves, Reserve, ReserveRule } from '@/features/planning/hooks/useReserves';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Textarea } from '@/components/ui/textarea';


const COLORS = ['#00FF7F', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#84CC16'];

function ReserveCard({ reserve, rules, transactions, onDeposit, onWithdraw, onEdit, onDelete }: {
  reserve: Reserve;
  rules: ReserveRule[];
  transactions: any[];
  onDeposit: () => void;
  onWithdraw: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const progress = reserve.target_amount ? Math.min(100, (reserve.current_amount / reserve.target_amount) * 100) : null;
  const reserveRules = rules.filter(r => r.reserve_id === reserve.id);
  const reserveTxs = transactions.filter(t => t.reserve_id === reserve.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl " style={{ backgroundColor: reserve.color + '20', border: `1px solid ${reserve.color}30` }}>
            {renderIcon(reserve.icon, "w-6 h-6")}
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{reserve.name}</h3>
            {reserve.description && <p className="text-xs text-muted-foreground mt-0.5">{reserve.description}</p>}
          </div>
        </div>
        <div className="flex gap-1">
          <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors">
            <Settings className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-end justify-between mb-2">
          <span className="text-2xl font-bold text-foreground">{formatCurrency(reserve.current_amount)}</span>
          {reserve.target_amount && (
            <span className="text-xs text-muted-foreground">Meta: {formatCurrency(reserve.target_amount)}</span>
          )}
        </div>
        {progress !== null && (
          <div>
            <Progress value={progress} className="h-2" style={{ '--progress-color': reserve.color } as any} />
            <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(1)}% da meta</p>
          </div>
        )}
      </div>

      {reserveRules.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {reserveRules.map(rule => (
            <span key={rule.id} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full">
              {rule.rule_type === 'percentage' ? `${rule.percentage}%` : rule.rule_type === 'fixed' ? formatCurrency(rule.fixed_amount ?? 0) : 'Condicional'} — {rule.name}
            </span>
          ))}
        </div>
      )}

      <div className="text-xs text-muted-foreground">
        {reserveTxs.length} movimentações
      </div>

      <div className="flex gap-2">
        <Button onClick={onDeposit} size="sm" className="flex-1 rounded-xl" variant="outline">
          <ArrowDownCircle className="w-3.5 h-3.5 mr-1.5 text-income" /> Depositar
        </Button>
        <Button onClick={onWithdraw} size="sm" className="flex-1 rounded-xl" variant="outline">
          <ArrowUpCircle className="w-3.5 h-3.5 mr-1.5 text-expense" /> Sacar
        </Button>
      </div>
    </motion.div>
  );
}

export default function ReservesPage() {
  const { reserves, rules, reserveTransactions, isLoading, isError, refetch, addReserve, updateReserve, deleteReserve, addRule, deleteRule, depositToReserve, withdrawFromReserve, applyRulesToIncome } = useReserves();
  const { toast } = useToast();

  const [showCreate, setShowCreate] = useState(false);
  const [editingReserve, setEditingReserve] = useState<Reserve | null>(null);
  const [showRules, setShowRules] = useState<string | null>(null);
  const [depositTarget, setDepositTarget] = useState<string | null>(null);
  const [withdrawTarget, setWithdrawTarget] = useState<string | null>(null);
  const [showSimulate, setShowSimulate] = useState(false);
  const [simulateAmount, setSimulateAmount] = useState('');

  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Filtered reserves
  const filteredReserves = reserves.filter(r =>
    r.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredReserves.length / ITEMS_PER_PAGE);
  const paginatedReserves = useMemo(
    () => filteredReserves.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE),
    [filteredReserves, currentPage]
  );

  // Form state
  const [form, setForm] = useState({ name: '', description: '', icon: '🐷', color: '#00FF7F', target_amount: '' });
  const [ruleForm, setRuleForm] = useState<{ name: string; rule_type: 'percentage' | 'fixed' | 'conditional'; percentage: string; fixed_amount: string; condition_type: 'always' | 'greater_than' | 'less_than'; condition_value: string }>({ name: '', rule_type: 'percentage', percentage: '', fixed_amount: '', condition_type: 'always', condition_value: '' });
  const [moveAmount, setMoveAmount] = useState('');
  const [moveDesc, setMoveDesc] = useState('');

  const resetForm = () => setForm({ name: '', description: '', icon: 'FaPiggyBank', color: '#00FF7F', target_amount: '' });

  const handleCreate = async () => {
    if (!form.name) return;
    try {
      await addReserve.mutateAsync({ name: form.name, description: form.description || null, icon: form.icon, color: form.color, target_amount: form.target_amount ? parseFloat(form.target_amount) : null });
      toast({ title: 'Reserva criada!' });
      setShowCreate(false);
      resetForm();
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleAddRule = async () => {
    if (!showRules || !ruleForm.name) return;
    try {
      await addRule.mutateAsync({
        reserve_id: showRules,
        name: ruleForm.name,
        rule_type: ruleForm.rule_type,
        percentage: ruleForm.percentage ? parseFloat(ruleForm.percentage) : null,
        fixed_amount: ruleForm.fixed_amount ? parseFloat(ruleForm.fixed_amount) : null,
        condition_type: ruleForm.condition_type,
        condition_value: ruleForm.condition_value ? parseFloat(ruleForm.condition_value) : null,
        priority: 0,
      });
      toast({ title: 'Regra adicionada!' });
      setRuleForm({ name: '', rule_type: 'percentage', percentage: '', fixed_amount: '', condition_type: 'always', condition_value: '' });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleDeposit = async () => {
    if (!depositTarget || !moveAmount) return;
    try {
      await depositToReserve.mutateAsync({ reserveId: depositTarget, amount: parseFloat(moveAmount), description: moveDesc || undefined });
      toast({ title: 'Depósito realizado!' });
      setDepositTarget(null); setMoveAmount(''); setMoveDesc('');
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const handleWithdraw = async () => {
    if (!withdrawTarget || !moveAmount) return;
    try {
      await withdrawFromReserve.mutateAsync({ reserveId: withdrawTarget, amount: parseFloat(moveAmount), description: moveDesc || undefined });
      toast({ title: 'Saque realizado!' });
      setWithdrawTarget(null); setMoveAmount(''); setMoveDesc('');
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const simulation = simulateAmount ? applyRulesToIncome(parseFloat(simulateAmount)) : [];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-52 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-3xl">⚠️</div>
        <h3 className="font-semibold text-foreground">Erro ao carregar reservas</h3>
        <p className="text-sm text-muted-foreground max-w-sm">Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.</p>
        <Button onClick={() => refetch()} variant="outline" className="rounded-xl">Tentar novamente</Button>
      </div>
    );
  }

  const ReserveForm = (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Nome</Label>
        <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Ex: Reserva de Emergência" className="mt-1 bg-secondary border-0 rounded-xl" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Descrição (opcional)</Label>
        <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Para o quê é essa reserva?" className="mt-1 bg-secondary border-0 rounded-xl text-sm" rows={2} />
      </div>
      <div className="flex items-start gap-4">
        <div className="shrink-0">
          <Label className="text-xs text-muted-foreground mb-1 block">Ícone</Label>
          <IconPicker value={form.icon} onChange={icon => setForm(f => ({ ...f, icon }))} className="bg-secondary rounded-xl h-12 w-12" />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Cor</Label>
        <div className="mt-1 flex gap-2 flex-wrap">
          {COLORS.map(color => (
            <button key={color} onClick={() => setForm(f => ({ ...f, color }))} className="w-8 h-8 rounded-full transition-all" style={{ backgroundColor: color, outline: form.color === color ? `3px solid ${color}` : 'none', outlineOffset: '2px' }} />
          ))}
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Meta (opcional)</Label>
        <Input type="number" value={form.target_amount} onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))} placeholder="R$ 0,00" className="mt-1 bg-secondary border-0 rounded-xl" />
      </div>
      <Button onClick={handleCreate} className="w-full rounded-xl" disabled={!form.name}>Criar Reserva</Button>
    </div>
  );

  const activeReserve = showRules ? reserves.find(r => r.id === showRules) : null;
  const activeRules = showRules ? rules.filter(r => r.reserve_id === showRules) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <PiggyBank className="w-6 h-6 text-primary" /> Reservas
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Organize seu dinheiro em poupanças com regras automáticas</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowSimulate(true)} size="sm" className="rounded-xl">
            <TrendingUp className="w-4 h-4 mr-1.5" /> Simular
          </Button>
          <Button onClick={() => setShowCreate(true)} size="sm" className="rounded-2xl">
            <Plus className="w-4 h-4 mr-1.5" /> Nova Reserva
          </Button>
        </div>
      </div>

      {/* Search */}
      {reserves.length > 0 && (
        <div className="relative max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar reserva por nome..."
            className="pl-9 bg-secondary border-0 rounded-xl"
          />
        </div>
      )}

      {/* Summary */}
      {reserves.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <PiggyBank className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total em Reservas</p>
            <p className="text-xl font-bold text-foreground">{formatCurrency(reserves.reduce((s, r) => s + r.current_amount, 0))}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-muted-foreground">{reserves.length} reservas</p>
            <p className="text-sm text-muted-foreground">{rules.length} regras ativas</p>
          </div>
        </div>
      )}

      {/* Grid */}
      {filteredReserves.length === 0 && reserves.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 text-3xl">🐷</div>
          <h3 className="font-semibold text-foreground mb-1">Nenhuma reserva criada</h3>
          <p className="text-sm text-muted-foreground mb-4">Crie reservas para organizar seu dinheiro com objetivos específicos</p>
          <Button onClick={() => setShowCreate(true)} className="rounded-xl"><Plus className="w-4 h-4 mr-1.5" /> Criar Reserva</Button>
        </motion.div>
      ) : filteredReserves.length === 0 && reserves.length > 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-muted-foreground">Nenhuma reserva encontrada com a busca selecionada.</p>
          <Button variant="outline" onClick={() => { setSearchTerm(''); setCurrentPage(1); }} className="rounded-xl mt-3">Limpar busca</Button>
        </motion.div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {paginatedReserves.map(reserve => (
              <ReserveCard
                key={reserve.id}
                reserve={reserve}
                rules={rules}
                transactions={reserveTransactions}
                onDeposit={() => { setDepositTarget(reserve.id); setMoveAmount(''); setMoveDesc(''); }}
                onWithdraw={() => { setWithdrawTarget(reserve.id); setMoveAmount(''); setMoveDesc(''); }}
                onEdit={() => setShowRules(reserve.id)}
                onDelete={async () => { await deleteReserve.mutateAsync(reserve.id); toast({ title: 'Reserva excluída' }); }}
              />
            ))}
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
        </>
      )}

      {/* Create Sheet */}
      <ResponsiveSheet open={showCreate} onOpenChange={setShowCreate} title="Nova Reserva" subtitle="Crie uma poupança com nome e objetivo">
        {ReserveForm}
      </ResponsiveSheet>

      {/* Rules Sheet */}
      <ResponsiveSheet open={!!showRules} onOpenChange={(v) => !v && setShowRules(null)} title={`Regras — ${activeReserve?.name || ''}`} subtitle="Define como a receita é distribuída automaticamente" maxWidth="max-w-xl">
        <div className="space-y-4">
          {activeRules.length === 0 && <p className="text-sm text-muted-foreground py-2">Nenhuma regra definida.</p>}
          {activeRules.map(rule => (
            <div key={rule.id} className="flex items-center justify-between bg-secondary rounded-xl px-4 py-3">
              <div>
                <p className="text-sm font-medium text-foreground">{rule.name}</p>
                <p className="text-xs text-muted-foreground">
                  {rule.rule_type === 'percentage' ? `${rule.percentage}% da receita` : rule.rule_type === 'fixed' ? `${formatCurrency(rule.fixed_amount ?? 0)} fixo` : `Condicional (${rule.condition_type})`}
                </p>
              </div>
              <button onClick={() => deleteRule.mutateAsync(rule.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}

          <div className="border border-dashed border-border rounded-xl p-4 space-y-3">
            <p className="text-xs font-medium text-muted-foreground">Nova regra</p>
            <Input value={ruleForm.name} onChange={e => setRuleForm(f => ({ ...f, name: e.target.value }))} placeholder="Nome da regra" className="bg-secondary border-0 rounded-xl" />
            <Select value={ruleForm.rule_type} onValueChange={(v: any) => setRuleForm(f => ({ ...f, rule_type: v }))}>
              <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">Percentual</SelectItem>
                <SelectItem value="fixed">Valor Fixo</SelectItem>
                <SelectItem value="conditional">Condicional</SelectItem>
              </SelectContent>
            </Select>
            {(ruleForm.rule_type as string) === 'percentage' && <Input type="number" value={ruleForm.percentage} onChange={e => setRuleForm(f => ({ ...f, percentage: e.target.value }))} placeholder="Ex: 20 (= 20%)" className="bg-secondary border-0 rounded-xl" />}
            {(ruleForm.rule_type as string) === 'fixed' && <Input type="number" value={ruleForm.fixed_amount} onChange={e => setRuleForm(f => ({ ...f, fixed_amount: e.target.value }))} placeholder="Ex: 500" className="bg-secondary border-0 rounded-xl" />}
            {(ruleForm.rule_type as string) === 'conditional' && (
              <div className="flex gap-2">
                <Select value={ruleForm.condition_type} onValueChange={(v: any) => setRuleForm(f => ({ ...f, condition_type: v }))}>
                  <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="always">Sempre</SelectItem>
                    <SelectItem value="greater_than">Maior que</SelectItem>
                    <SelectItem value="less_than">Menor que</SelectItem>
                  </SelectContent>
                </Select>
                {ruleForm.condition_type !== 'always' && <Input type="number" value={ruleForm.condition_value} onChange={e => setRuleForm(f => ({ ...f, condition_value: e.target.value }))} placeholder="Valor" className="bg-secondary border-0 rounded-xl" />}
              </div>
            )}
            <Button onClick={handleAddRule} className="w-full rounded-xl" disabled={!ruleForm.name}><Plus className="w-4 h-4 mr-1.5" /> Adicionar Regra</Button>
          </div>
        </div>
      </ResponsiveSheet>

      {/* Deposit Sheet */}
      <ResponsiveSheet open={!!depositTarget} onOpenChange={(v) => !v && setDepositTarget(null)} title="Depositar na Reserva">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Valor</Label>
            <Input type="number" value={moveAmount} onChange={e => setMoveAmount(e.target.value)} placeholder="R$ 0,00" className="mt-1 bg-secondary border-0 rounded-xl text-lg font-semibold" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Descrição (opcional)</Label>
            <Input value={moveDesc} onChange={e => setMoveDesc(e.target.value)} placeholder="Ex: Aporte mensal" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <Button onClick={handleDeposit} className="w-full rounded-xl" disabled={!moveAmount}>Depositar</Button>
        </div>
      </ResponsiveSheet>

      {/* Withdraw Sheet */}
      <ResponsiveSheet open={!!withdrawTarget} onOpenChange={(v) => !v && setWithdrawTarget(null)} title="Sacar da Reserva">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Valor</Label>
            <Input type="number" value={moveAmount} onChange={e => setMoveAmount(e.target.value)} placeholder="R$ 0,00" className="mt-1 bg-secondary border-0 rounded-xl text-lg font-semibold" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Descrição (opcional)</Label>
            <Input value={moveDesc} onChange={e => setMoveDesc(e.target.value)} placeholder="Ex: Uso emergencial" className="mt-1 bg-secondary border-0 rounded-xl" />
          </div>
          <Button onClick={handleWithdraw} variant="destructive" className="w-full rounded-xl" disabled={!moveAmount}>Sacar</Button>
        </div>
      </ResponsiveSheet>

      {/* Simulate Sheet */}
      <ResponsiveSheet open={showSimulate} onOpenChange={setShowSimulate} title="Simular Distribuição" subtitle="Veja como uma receita seria distribuída entre suas reservas">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Valor da Receita</Label>
            <Input type="number" value={simulateAmount} onChange={e => setSimulateAmount(e.target.value)} placeholder="R$ 0,00" className="mt-1 bg-secondary border-0 rounded-xl text-lg font-semibold" />
          </div>
          {simulation.length > 0 ? (
            <div className="space-y-2">
              {simulation.map((s, i) => (
                <div key={i} className="flex items-center justify-between bg-secondary rounded-xl px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{s.reserve_name}</p>
                    <p className="text-xs text-muted-foreground">{s.rule_name}</p>
                  </div>
                  <span className="font-semibold text-income">{formatCurrency(s.amount)}</span>
                </div>
              ))}
              <div className="flex justify-between px-4 pt-2 border-t border-border">
                <span className="text-sm font-medium">Total distribuído</span>
                <span className="font-bold text-primary">{formatCurrency(simulation.reduce((s, r) => s + r.amount, 0))}</span>
              </div>
            </div>
          ) : simulateAmount ? (
            <p className="text-sm text-muted-foreground py-4 text-center">Nenhuma regra se aplica a esse valor. Adicione regras nas suas reservas.</p>
          ) : null}
        </div>
      </ResponsiveSheet>
    </div>
  );
}


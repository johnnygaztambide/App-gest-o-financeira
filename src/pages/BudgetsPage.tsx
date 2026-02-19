import { useBudgets } from '@/hooks/useBudgets';
import { useCategories } from '@/hooks/useCategories';
import { useTransactions } from '@/hooks/useTransactions';
import { MonthSelector } from '@/components/MonthSelector';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion } from 'framer-motion';
import {
  Plus, PieChart, Trash2, Sparkles, Eye, CopyPlus, ArrowRightLeft,
  Calendar, ArrowUpDown, SlidersHorizontal, X, MoreHorizontal, Pencil,
  CheckCircle2, AlertTriangle, TrendingUp, TrendingDown, ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useState, useRef, useMemo } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useFinance } from '@/contexts/FinanceContext';
import { useProfile } from '@/hooks/useProfile';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ConfirmDeleteDialog } from '@/components/ConfirmDeleteDialog';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

// SVG circular progress ring
const CircularProgress = ({ pct, size = 72, stroke = 5, color = 'hsl(var(--primary))' }: { pct: number; size?: number; stroke?: number; color?: string }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(pct, 100) / 100) * circ;
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--border))" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        className="transition-all duration-1000"
      />
    </svg>
  );
};

// Half-circle gauge for Monthly Budget
const GaugeChart = ({ pct, size = 180 }: { pct: number; size?: number }) => {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const halfCirc = Math.PI * r;
  const offset = halfCirc - (Math.min(pct, 100) / 100) * halfCirc;
  return (
    <svg width={size} height={size / 2 + 10} viewBox={`0 0 ${size} ${size / 2 + 10}`}>
      <path
        d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`}
        fill="none" stroke="hsl(var(--border))" strokeWidth={stroke} strokeLinecap="round"
      />
      <path
        d={`M ${stroke / 2} ${size / 2} A ${r} ${r} 0 0 1 ${size - stroke / 2} ${size / 2}`}
        fill="none" stroke="hsl(var(--primary))" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={halfCirc} strokeDashoffset={offset}
        className="transition-all duration-1000"
      />
    </svg>
  );
};

const BudgetsPage = () => {
  const isMobile = useIsMobile();
  const { currentMonth } = useFinance();
  const { budgets, isLoading, addBudget, updateBudget, deleteBudget } = useBudgets(currentMonth);
  const { categories } = useCategories();
  const { transactions } = useTransactions(currentMonth);
  const { toast } = useToast();
  const { user } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const showValues = !(profile?.hide_values);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [suggestingId, setSuggestingId] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const [copyingNext, setCopyingNext] = useState(false);
  // Inline editing
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);

  // Move balance dialog
  const [moveDialog, setMoveDialog] = useState(false);
  const [moveFrom, setMoveFrom] = useState('');
  const [moveTo, setMoveTo] = useState('');
  const [moveAmount, setMoveAmount] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'on_track' | 'attention'>('all');

  const expenseCategories = categories.filter(c => c.type === 'expense');

  const getSpent = (catId: string) =>
    transactions
      .filter((t: any) => t.type === 'expense' && t.category_id === catId)
      .reduce((s: number, t: any) => s + Number(t.amount), 0);

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const today = new Date();
  const isCurrentMonth = today.getMonth() === currentMonth.getMonth() && today.getFullYear() === currentMonth.getFullYear();
  const daysRemaining = isCurrentMonth ? Math.max(daysInMonth - today.getDate(), 1) : daysInMonth;

  const totalPlanned = budgets.reduce((s: number, b: any) => s + Number(b.planned_amount), 0);
  const totalSpent = budgets.reduce((s: number, b: any) => s + getSpent(b.category_id), 0);
  const overallPct = totalPlanned > 0 ? Math.min((totalSpent / totalPlanned) * 100, 100) : 0;

  // Filtered budgets
  const filteredBudgets = useMemo(() => {
    if (statusFilter === 'all') return budgets;
    return budgets.filter((b: any) => {
      const spent = getSpent(b.category_id);
      const pct = Number(b.planned_amount) > 0 ? (spent / Number(b.planned_amount)) * 100 : 0;
      if (statusFilter === 'attention') return pct >= 80;
      return pct < 80; // on_track
    });
  }, [budgets, statusFilter, transactions]);

  // Most expenses ranking
  const mostExpenses = useMemo(() => {
    const byCat: Record<string, { name: string; icon: string; color: string; amount: number }> = {};
    transactions.filter((t: any) => t.type === 'expense').forEach((t: any) => {
      const cat = t.category || categories.find((c: any) => c.id === t.category_id);
      const key = t.category_id || 'other';
      if (!byCat[key]) {
        byCat[key] = { name: cat?.name || 'Outros', icon: cat?.icon || '📦', color: cat?.color || '#94a3b8', amount: 0 };
      }
      byCat[key].amount += Number(t.amount);
    });
    return Object.values(byCat).sort((a, b) => b.amount - a.amount).slice(0, 7);
  }, [transactions, categories]);

  const totalExpenses = mostExpenses.reduce((s, e) => s + e.amount, 0);

  // --- Handlers (unchanged logic) ---
  const startEditing = (budgetId: string, currentValue: number) => {
    setEditingBudgetId(budgetId);
    setEditingValue(String(currentValue));
    setTimeout(() => editInputRef.current?.select(), 50);
  };

  const saveInlineEdit = async (budgetId: string) => {
    try {
      let val: number;
      try { val = Function('"use strict";return (' + editingValue.replace(/[^0-9+\-*/().]/g, '') + ')')() as number; }
      catch { val = parseFloat(editingValue); }
      if (isNaN(val) || val <= 0) { setEditingBudgetId(null); return; }
      await updateBudget.mutateAsync({ id: budgetId, planned_amount: val });
      toast({ title: 'Orçamento atualizado!' });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
    setEditingBudgetId(null);
  };

  const handleAdd = async () => {
    if (!categoryId || !amount) return;
    try {
      await addBudget.mutateAsync({ category_id: categoryId, month: currentMonth.getMonth() + 1, year: currentMonth.getFullYear(), planned_amount: parseFloat(amount) });
      setShowAdd(false); setCategoryId(''); setAmount('');
      toast({ title: 'Orçamento criado!' });
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  const handleSuggestAmount = async (catId: string) => {
    if (!user) return;
    setSuggestingId(catId);
    try {
      const now = new Date();
      const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
      const { data, error } = await supabase.from('transactions').select('amount').eq('type', 'expense').eq('category_id', catId)
        .gte('date', threeMonthsAgo.toISOString().split('T')[0]).lt('date', new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]);
      if (error) throw error;
      if (!data || data.length === 0) { toast({ title: 'Sem histórico', description: 'Não há gastos nos últimos 3 meses nesta categoria.' }); return; }
      const avg = Math.round(data.reduce((s, t) => s + Number(t.amount), 0) / 3);
      setAmount(String(avg));
      toast({ title: 'Sugestão aplicada', description: `Média dos últimos 3 meses: ${formatCurrency(avg)}` });
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
    finally { setSuggestingId(null); }
  };

  const handleCopyFromPrevious = async () => {
    if (!user) return;
    setCopying(true);
    try {
      const prev = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
      const { data: prevBudgets, error } = await supabase.from('budgets').select('*').eq('user_id', user.id).eq('month', prev.getMonth() + 1).eq('year', prev.getFullYear());
      if (error) throw error;
      if (!prevBudgets || prevBudgets.length === 0) { toast({ title: 'Sem orçamentos', description: 'Não há orçamentos no mês anterior.' }); return; }
      const existingCatIds = new Set(budgets.map((b: any) => b.category_id));
      const toCopy = prevBudgets.filter(b => !existingCatIds.has(b.category_id));
      if (toCopy.length === 0) { toast({ title: 'Nada a copiar', description: 'Todas as categorias já possuem orçamento neste mês.' }); return; }
      for (const b of toCopy) { await addBudget.mutateAsync({ category_id: b.category_id!, month: currentMonth.getMonth() + 1, year: currentMonth.getFullYear(), planned_amount: Number(b.planned_amount) }); }
      toast({ title: `${toCopy.length} orçamento(s) copiado(s)!` });
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
    finally { setCopying(false); }
  };

  const handleCopyToNext = async () => {
    if (!user) return;
    setCopyingNext(true);
    try {
      const next = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
      const nextMonth = next.getMonth() + 1;
      const nextYear = next.getFullYear();
      const { data: existingBudgets, error: fetchErr } = await supabase.from('budgets').select('category_id').eq('user_id', user.id).eq('month', nextMonth).eq('year', nextYear);
      if (fetchErr) throw fetchErr;
      const existingCatIds = new Set((existingBudgets || []).map((b: any) => b.category_id));
      const toCopy = budgets.filter((b: any) => !existingCatIds.has(b.category_id));
      if (toCopy.length === 0) { toast({ title: 'Nada a copiar', description: 'O próximo mês já possui todos os orçamentos.' }); setCopyingNext(false); return; }
      for (const b of toCopy) {
        await addBudget.mutateAsync({ category_id: (b as any).category_id!, month: nextMonth, year: nextYear, planned_amount: Number((b as any).planned_amount) });
      }
      toast({ title: `${toCopy.length} orçamento(s) copiado(s) para o próximo mês!` });
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
    finally { setCopyingNext(false); }
  };

  const handleMoveBalance = async () => {
    if (!moveFrom || !moveTo || !moveAmount || moveFrom === moveTo) return;
    const val = parseFloat(moveAmount); if (isNaN(val) || val <= 0) return;
    const fromBudget = budgets.find((b: any) => b.id === moveFrom);
    const toBudget = budgets.find((b: any) => b.id === moveTo);
    if (!fromBudget || !toBudget) return;
    const available = Number((fromBudget as any).planned_amount) - getSpent((fromBudget as any).category_id);
    if (val > available) { toast({ title: 'Saldo insuficiente', description: `Disponível: ${formatCurrency(available)}`, variant: 'destructive' }); return; }
    try {
      await updateBudget.mutateAsync({ id: moveFrom, planned_amount: Number((fromBudget as any).planned_amount) - val });
      await updateBudget.mutateAsync({ id: moveTo, planned_amount: Number((toBudget as any).planned_amount) + val });
      toast({ title: 'Saldo transferido!', description: `${formatCurrency(val)} movido com sucesso.` });
      setMoveDialog(false); setMoveFrom(''); setMoveTo(''); setMoveAmount('');
    } catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
  };

  // --- Loading ---
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="px-5 pt-12 space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  // Shared dialogs
  const renderDialogs = () => (
    <>
      <ResponsiveSheet open={showAdd} onOpenChange={setShowAdd} title="Novo Orçamento">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Categoria</Label>
            <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setAmount(''); }}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {expenseCategories.map(c => (
                  <SelectItem key={c.id} value={c.id}><span className="flex items-center gap-2"><span>{c.icon}</span>{c.name}</span></SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Valor planejado (R$)</Label>
              {categoryId && (
                <button onClick={() => handleSuggestAmount(categoryId)} disabled={suggestingId === categoryId} className="flex items-center gap-1 text-xs text-primary font-medium hover:underline">
                  <Sparkles className="w-3 h-3" />{suggestingId === categoryId ? 'Calculando...' : 'Sugerir com base no histórico'}
                </button>
              )}
            </div>
            <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <Button onClick={handleAdd} disabled={addBudget.isPending} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
            {addBudget.isPending ? 'Salvando...' : 'Criar Orçamento'}
          </Button>
        </div>
      </ResponsiveSheet>

      <Dialog open={moveDialog} onOpenChange={setMoveDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Mover Saldo entre Orçamentos</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">De qual categoria</Label>
              <Select value={moveFrom} onValueChange={setMoveFrom}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {budgets.map((b: any) => (
                    <SelectItem key={b.id} value={b.id}>{b.category?.icon} {b.category?.name} — Disponível: {formatCurrency(Number(b.planned_amount) - getSpent(b.category_id))}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Para qual categoria</Label>
              <Select value={moveTo} onValueChange={setMoveTo}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {budgets.filter((b: any) => b.id !== moveFrom).map((b: any) => (
                    <SelectItem key={b.id} value={b.id}>{b.category?.icon} {b.category?.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Valor (R$)</Label>
              <Input type="number" value={moveAmount} onChange={e => setMoveAmount(e.target.value)} placeholder="0,00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <Button onClick={handleMoveBalance} disabled={!moveFrom || !moveTo || !moveAmount} className="w-full h-12 rounded-xl gradient-primary text-primary-foreground font-semibold">
              Transferir Saldo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            try { await deleteBudget.mutateAsync(deleteId); toast({ title: 'Orçamento removido' }); }
            catch (e: any) { toast({ title: 'Erro', description: e.message, variant: 'destructive' }); }
            setDeleteId(null);
          }
        }}
        title="Excluir orçamento"
        description="Deseja excluir este orçamento? Essa ação não pode ser desfeita."
        isPending={deleteBudget.isPending}
      />
    </>
  );

  // ==================== DESKTOP VIEW ====================
  if (!isMobile) {
    return (
      <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Orçamentos</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Crie e acompanhe seus orçamentos</p>
          </div>
          <div className="flex items-center gap-2">
            {budgets.length > 1 && (
              <Button onClick={() => setMoveDialog(true)} variant="outline" size="sm" className="rounded-xl gap-1.5 text-xs">
                <ArrowRightLeft className="w-3.5 h-3.5" /> Mover
              </Button>
            )}
            <Button onClick={handleCopyFromPrevious} disabled={copying} variant="outline" size="sm" className="rounded-xl gap-1.5 text-xs">
              <CopyPlus className="w-3.5 h-3.5" /> {copying ? 'Copiando...' : 'Copiar Anterior'}
            </Button>
            <Button onClick={handleCopyToNext} disabled={copyingNext} variant="outline" size="sm" className="rounded-xl gap-1.5 text-xs">
              <ArrowRight className="w-3.5 h-3.5" /> {copyingNext ? 'Copiando...' : 'Copiar p/ próximo'}
            </Button>
            <Button onClick={() => setShowAdd(true)} className="gradient-primary text-primary-foreground rounded-xl gap-2">
              <Plus className="w-4 h-4" /> Novo Orçamento
            </Button>
          </div>
        </div>

        {/* Filter toolbar */}
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 text-muted-foreground">
            <Calendar className="w-3 h-3" />
            <div className="scale-90 origin-left"><MonthSelector /></div>
          </div>
          <button className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 hover:bg-secondary transition-colors text-muted-foreground">
            <ArrowUpDown className="w-3 h-3" /> Ordenar: Padrão
          </button>
          <button className="flex items-center gap-1.5 text-xs border rounded-lg px-3 py-1.5 hover:bg-secondary transition-colors text-muted-foreground">
            <SlidersHorizontal className="w-3 h-3" />
          </button>
        </div>

        {/* Status pills */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          {statusFilter !== 'all' && (
            <span className="flex items-center gap-1 text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full font-medium">
              {statusFilter === 'on_track' ? 'No caminho' : 'Atenção'}
              <button onClick={() => setStatusFilter('all')}><X className="w-3 h-3" /></button>
            </span>
          )}
          {statusFilter !== 'on_track' && (
            <button onClick={() => setStatusFilter('on_track')} className="text-xs text-muted-foreground hover:text-foreground">Status: No caminho ↓</button>
          )}
          {statusFilter !== 'attention' && (
            <button onClick={() => setStatusFilter('attention')} className="text-xs text-muted-foreground hover:text-foreground">Status: Atenção ↓</button>
          )}
          {statusFilter !== 'all' && (
            <button onClick={() => setStatusFilter('all')} className="text-xs text-muted-foreground hover:text-foreground ml-2">Limpar filtros</button>
          )}
          <span className="text-xs text-muted-foreground ml-auto">{filteredBudgets.length} itens</span>
        </div>

        {/* Main 3-column layout */}
        <div className="grid grid-cols-12 gap-6">
          {/* Budget cards (left, 8 cols) */}
          <div className="col-span-8">
            {filteredBudgets.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {filteredBudgets.map((b: any, i: number) => {
                  const cat = b.category;
                  const spent = getSpent(b.category_id);
                  const planned = Number(b.planned_amount);
                  const pct = planned > 0 ? Math.min((spent / planned) * 100, 100) : 0;
                  const remaining = planned - spent;
                  const isOnTrack = pct < 80;
                  const isEditing = editingBudgetId === b.id;

                  return (
                    <motion.div
                      key={b.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="bg-card rounded-2xl border p-5 group relative"
                    >
                      {/* Title + edit icon */}
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-sm">{cat?.icon} {cat?.name || 'Categoria'}</h3>
                        <button
                          onClick={() => startEditing(b.id, planned)}
                          className="p-1 rounded-lg hover:bg-secondary transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                      </div>

                      {/* Ring + amounts row */}
                      <div className="flex items-center gap-4">
                        {/* Circular progress */}
                        <div className="relative flex-shrink-0">
                          <CircularProgress
                            pct={pct}
                            size={72}
                            stroke={5}
                            color={isOnTrack ? 'hsl(var(--primary))' : '#ef4444'}
                          />
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <p className="text-[9px] text-muted-foreground">{pct.toFixed(0)}% gasto</p>
                            <p className="text-xs font-bold">
                              {showValues ? formatCurrency(spent).replace('R$\u00a0', 'R$ ') : '••••'}
                            </p>
                          </div>
                        </div>

                        {/* Left amount */}
                        <div>
                          <p className="text-[10px] text-muted-foreground mb-0.5">Restante</p>
                          {isEditing ? (
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editingValue}
                              onChange={e => setEditingValue(e.target.value)}
                              onBlur={() => saveInlineEdit(b.id)}
                              onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(b.id); if (e.key === 'Escape') setEditingBudgetId(null); }}
                              className="w-24 bg-secondary border border-primary/30 rounded px-1 py-0.5 text-lg font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                              autoFocus
                            />
                          ) : (
                            <>
                              <span className="text-xl font-bold font-display">
                                {showValues ? formatCurrency(Math.max(0, remaining)).split(',')[0] : '••••'}
                              </span>
                              {showValues && (
                                <span className="text-xl font-bold text-muted-foreground/40">
                                  ,{formatCurrency(Math.max(0, remaining)).split(',')[1]}
                                </span>
                              )}
                              <span className="text-xs text-muted-foreground ml-0.5">/{showValues ? formatCurrency(planned) : '••••'}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Status badge */}
                      <div className="mt-3">
                        {isOnTrack ? (
                          <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                             <CheckCircle2 className="w-3 h-3" /> no caminho
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] text-red-500 font-medium">
                             <AlertTriangle className="w-3 h-3" /> atenção
                          </span>
                        )}
                      </div>

                      {/* Delete on hover */}
                      <div className="absolute top-2 right-10 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => navigate(`/transactions?category=${b.category_id}`)} className="p-1 rounded-lg hover:bg-secondary">
                          <Eye className="w-3 h-3 text-muted-foreground" />
                        </button>
                        <button onClick={() => setDeleteId(b.id)} className="p-1 rounded-lg hover:bg-destructive/10">
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : budgets.length === 0 ? (
              <div className="bg-card rounded-2xl border p-12 text-center">
                <PieChart className="w-16 h-16 mx-auto mb-4 text-primary/20" />
                 <h3 className="text-lg font-semibold mb-1">Nenhum orçamento definido</h3>
                 <p className="text-sm text-muted-foreground mb-6">Defina limites para suas categorias e controle seus gastos</p>
                 <Button onClick={() => setShowAdd(true)} className="gradient-primary text-primary-foreground rounded-xl gap-2">
                   <Plus className="w-4 h-4" /> Novo Orçamento
                 </Button>
              </div>
            ) : (
              <div className="bg-card rounded-2xl border p-8 text-center text-muted-foreground">
                <p className="text-sm">Nenhum orçamento corresponde ao filtro</p>
              </div>
            )}
          </div>

          {/* Right sidebar (4 cols) */}
          <div className="col-span-4 space-y-6">
            {/* Monthly Budget - Gauge */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl border p-6"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-base">Orçamento Mensal</h3>
                <button className="p-1 rounded-lg hover:bg-secondary">
                  <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="mb-1">
                <span className="text-2xl font-bold font-display">
                  {showValues ? formatCurrency(totalPlanned).split(',')[0] : '••••••'}
                </span>
                {showValues && (
                  <span className="text-2xl font-bold text-muted-foreground/40">
                    ,{formatCurrency(totalPlanned).split(',')[1]}
                  </span>
                )}
              </div>

              {overallPct < 80 ? (
                <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mb-4">
                  <CheckCircle2 className="w-3 h-3" /> no caminho
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] text-red-500 font-medium mb-4">
                  <AlertTriangle className="w-3 h-3" /> atenção
                </span>
              )}

              <div className="relative flex justify-center">
                <GaugeChart pct={overallPct} size={180} />
                {/* Labels at gauge ends */}
                <div className="absolute bottom-0 left-2 text-right">
                  <p className="text-[9px] text-muted-foreground">{overallPct.toFixed(0)}% gasto</p>
                </div>
                <div className="absolute bottom-0 right-2 text-left">
                  <p className="text-xs font-bold">{showValues ? formatCurrency(totalPlanned) : '••••'}</p>
                </div>
              </div>

              <div className="text-center -mt-2">
                <span className="text-xl font-bold font-display">
                  {showValues ? formatCurrency(totalSpent).split(',')[0] : '••••'}
                </span>
                {showValues && (
                  <span className="text-xl font-bold text-muted-foreground/40">
                    ,{formatCurrency(totalSpent).split(',')[1]}
                  </span>
                )}
              </div>
            </motion.div>

            {/* Most Expenses */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-card rounded-2xl border p-6"
            >
              <div className="flex items-center justify-between mb-4">
                 <h3 className="font-semibold text-base">Maiores Despesas</h3>
                 <span className="text-xs text-muted-foreground">Este mês</span>
              </div>

              <div className="space-y-3">
                {mostExpenses.map((exp, idx) => {
                  const pctOfTotal = totalExpenses > 0 ? (exp.amount / totalExpenses) * 100 : 0;
                  return (
                    <div key={idx} className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-base flex-shrink-0">{exp.icon}</span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold">{showValues ? formatCurrency(exp.amount) : '••••'}</p>
                          <p className="text-[10px] text-muted-foreground truncate">{exp.name}</p>
                        </div>
                      </div>
                      <span className="flex items-center gap-0.5 text-xs font-medium text-red-500 flex-shrink-0">
                        <TrendingUp className="w-3 h-3" /> {pctOfTotal.toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
                {mostExpenses.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">Nenhuma despesa neste mês</p>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        {renderDialogs()}
      </div>
    );
  }

  // ==================== MOBILE VIEW (preserved) ====================
  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-8 md:pt-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="font-display text-2xl font-bold">Orçamentos</h1>
          <div className="flex items-center gap-2">
            {budgets.length > 1 && (
              <Button onClick={() => setMoveDialog(true)} size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs">
                <ArrowRightLeft className="w-3.5 h-3.5" /> Mover
              </Button>
            )}
            <Button onClick={handleCopyFromPrevious} disabled={copying} size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs">
              <CopyPlus className="w-3.5 h-3.5" /> {copying ? 'Copiando...' : 'Copiar Anterior'}
            </Button>
            <Button onClick={() => setShowAdd(true)} size="sm" className="gradient-primary text-primary-foreground rounded-xl">
              <Plus className="w-4 h-4 mr-1" /> Novo
            </Button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-3 mb-5">
          <MonthSelector />
        </div>

        {budgets.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-4 mb-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Consumo Total</span>
              <span className="text-sm text-muted-foreground">
                {showValues ? formatCurrency(totalSpent) : '••••'} / {showValues ? formatCurrency(totalPlanned) : '••••'}
              </span>
            </div>
            <div className="h-3 bg-secondary rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${overallPct}%` }} transition={{ duration: 1 }}
                className={`h-full rounded-full ${overallPct > 90 ? 'bg-expense' : overallPct > 70 ? 'bg-warning' : 'bg-income'}`} />
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-right">{overallPct.toFixed(0)}% utilizado</p>
          </motion.div>
        )}

        <div className="space-y-3">
          {budgets.map((b: any, i: number) => {
            const cat = b.category;
            const spent = getSpent(b.category_id);
            const planned = Number(b.planned_amount);
            const pct = planned > 0 ? Math.min((spent / planned) * 100, 100) : 0;
            const barColor = pct > 90 ? 'bg-expense' : pct > 70 ? 'bg-warning' : 'bg-income';
            const remaining = planned - spent;
            const dailyRemaining = remaining > 0 ? remaining / daysRemaining : 0;
            const isEditing = editingBudgetId === b.id;

            return (
              <motion.div key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{cat?.icon || '📦'}</span>
                    <span className="font-medium text-sm">{cat?.name || 'Categoria'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => navigate(`/transactions?category=${b.category_id}`)} className="p-1 rounded-lg hover:bg-secondary" title="Ver lançamentos">
                      <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <button onClick={() => setDeleteId(b.id)} className="p-1 rounded-lg hover:bg-destructive/10">
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    </button>
                  </div>
                </div>
                <div className="h-2 bg-secondary rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8 }} className={`h-full rounded-full ${barColor}`} />
                </div>
                <div className="flex justify-between mt-1.5">
                  <span className="text-xs text-muted-foreground">
                    {showValues ? formatCurrency(spent) : '••••'} /{' '}
                    {isEditing ? (
                      <input ref={editInputRef} type="text" value={editingValue} onChange={e => setEditingValue(e.target.value)}
                        onBlur={() => saveInlineEdit(b.id)} onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(b.id); if (e.key === 'Escape') setEditingBudgetId(null); }}
                        className="inline-block w-24 bg-secondary border border-primary/30 rounded px-1 py-0.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary" autoFocus />
                    ) : (
                      <button onClick={() => startEditing(b.id, planned)} className="hover:text-primary hover:underline cursor-pointer transition-colors" title="Clique para editar">
                        {formatCurrency(planned)}
                      </button>
                    )}
                  </span>
                  <div className="text-right">
                    <span className={`text-xs font-medium ${remaining >= 0 ? 'text-income' : 'text-expense'}`}>
                      {showValues ? (remaining >= 0 ? `Resta ${formatCurrency(remaining)}` : `Excedeu ${formatCurrency(Math.abs(remaining))}`) : '••••'}
                    </span>
                    {remaining > 0 && isCurrentMonth && (
                      <p className="text-[10px] text-muted-foreground">{showValues ? `${formatCurrency(dailyRemaining)}/dia restante` : '••••'}</p>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {budgets.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <PieChart className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Nenhum orçamento definido</p>
            <p className="text-xs mt-1">Defina limites para controlar seus gastos</p>
          </div>
        )}
      </div>

      {renderDialogs()}
    </div>
  );
};

export default BudgetsPage;

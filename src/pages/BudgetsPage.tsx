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
import { Card, CardContent } from '@/components/ui/card';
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

// Budget templates
const BUDGET_TEMPLATES = {
  conservative: {
    name: 'Conservador',
    description: 'Prioriza segurança e reserva financeira',
    distribution: {
      'Moradia': 25,
      'Alimentação': 20,
      'Transporte': 10,
      'Saúde': 8,
      'Educação': 7,
      'Lazer': 5,
      'Compras': 5,
      'Assinaturas': 3,
      'Outros': 2,
      'Reserva de Emergência': 15,
    },
  },
  moderate: {
    name: 'Moderado',
    description: 'Equilíbrio entre gastos e investimentos',
    distribution: {
      'Moradia': 25,
      'Alimentação': 15,
      'Transporte': 12,
      'Saúde': 6,
      'Educação': 8,
      'Lazer': 10,
      'Compras': 8,
      'Assinaturas': 5,
      'Outros': 3,
      'Reserva de Emergência': 8,
    },
  },
  aggressive: {
    name: 'Agressivo',
    description: 'Maximiza investimentos e lazer',
    distribution: {
      'Moradia': 20,
      'Alimentação': 12,
      'Transporte': 8,
      'Saúde': 5,
      'Educação': 10,
      'Lazer': 15,
      'Compras': 10,
      'Assinaturas': 5,
      'Outros': 5,
      'Reserva de Emergência': 10,
    },
  },
} as const;

// SVG circular progress ring
const CircularProgress = ({ pct, size = 80, stroke = 6, color = '#00FF7F' }: { pct: number; size?: number; stroke?: number; color?: string }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(pct, 100) / 100) * circ;
  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E5E7EB" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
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

  // Template states
  const [showTemplates, setShowTemplates] = useState(false);
  const [applyingTemplate, setApplyingTemplate] = useState(false);

  const { monthlyIncome } = useFinance();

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

  // --- Handlers ---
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
      toast({ title: 'Budget updated!' });
    } catch (e: any) {
      toast({ title: 'Error', description: e.message, variant: 'destructive' });
    }
    setEditingBudgetId(null);
  };

  const handleAdd = async () => {
    if (!categoryId || !amount) return;
    try {
      await addBudget.mutateAsync({ category_id: categoryId, month: currentMonth.getMonth() + 1, year: currentMonth.getFullYear(), planned_amount: parseFloat(amount) });
      setShowAdd(false); setCategoryId(''); setAmount('');
      toast({ title: 'Budget created!' });
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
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
      if (!data || data.length === 0) { toast({ title: 'No history', description: 'No spending in the last 3 months for this category.' }); return; }
      const avg = Math.round(data.reduce((s, t) => s + Number(t.amount), 0) / 3);
      setAmount(String(avg));
      toast({ title: 'Suggestion applied', description: `3-month average: ${formatCurrency(avg)}` });
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
    finally { setSuggestingId(null); }
  };

  const handleCopyFromPrevious = async () => {
    if (!user) return;
    setCopying(true);
    try {
      const prev = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
      const { data: prevBudgets, error } = await supabase.from('budgets').select('*').eq('user_id', user.id).eq('month', prev.getMonth() + 1).eq('year', prev.getFullYear());
      if (error) throw error;
      if (!prevBudgets || prevBudgets.length === 0) { toast({ title: 'No budgets', description: 'No budgets in the previous month.' }); return; }
      const existingCatIds = new Set(budgets.map((b: any) => b.category_id));
      const toCopy = prevBudgets.filter(b => !existingCatIds.has(b.category_id));
      if (toCopy.length === 0) { toast({ title: 'Nothing to copy', description: 'All categories already have a budget this month.' }); return; }
      for (const b of toCopy) { await addBudget.mutateAsync({ category_id: b.category_id!, month: currentMonth.getMonth() + 1, year: currentMonth.getFullYear(), planned_amount: Number(b.planned_amount) }); }
      toast({ title: `${toCopy.length} budget(s) copied!` });
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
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
      if (toCopy.length === 0) { toast({ title: 'Nothing to copy', description: 'Next month already has all budgets.' }); setCopyingNext(false); return; }
      for (const b of toCopy) {
        await addBudget.mutateAsync({ category_id: (b as any).category_id!, month: nextMonth, year: nextYear, planned_amount: Number((b as any).planned_amount) });
      }
      toast({ title: `${toCopy.length} budget(s) copied to next month!` });
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
    finally { setCopyingNext(false); }
  };

  // Apply budget template
  const applyTemplate = async (templateKey: 'conservative' | 'moderate' | 'aggressive') => {
    const template = BUDGET_TEMPLATES[templateKey];
    const income = monthlyIncome || 0;

    if (income <= 0) {
      toast({ title: 'Sem receita', description: 'Informe sua receita mensal primeiro.', variant: 'destructive' });
      return;
    }

    setApplyingTemplate(true);
    let created = 0;
    let errors = 0;

    const currentMonthNum = currentMonth.getMonth() + 1;
    const currentYearNum = currentMonth.getFullYear();

    for (const [catName, pct] of Object.entries(template.distribution)) {
      const cat = expenseCategories.find(c => c.name === catName);
      if (!cat) continue;

      const exists = budgets.some((b: any) => b.category_id === cat.id);
      if (exists) continue;

      const amount = Math.round((income * pct) / 100);

      try {
        await addBudget.mutateAsync({
          category_id: cat.id,
          month: currentMonthNum,
          year: currentYearNum,
          planned_amount: amount,
        });
        created++;
      } catch {
        errors++;
      }
    }

    setApplyingTemplate(false);
    setShowTemplates(false);
    toast({
      title: 'Template aplicado!',
      description: `${created} orçamento(s) criado(s). ${errors} erro(s).`,
    });
  };

  const handleMoveBalance = async () => {
    if (!moveFrom || !moveTo || !moveAmount || moveFrom === moveTo) return;
    const val = parseFloat(moveAmount); if (isNaN(val) || val <= 0) return;
    const fromBudget = budgets.find((b: any) => b.id === moveFrom);
    const toBudget = budgets.find((b: any) => b.id === moveTo);
    if (!fromBudget || !toBudget) return;
    const available = Number((fromBudget as any).planned_amount) - getSpent((fromBudget as any).category_id);
    if (val > available) { toast({ title: 'Insufficient balance', description: `Available: ${formatCurrency(available)}`, variant: 'destructive' }); return; }
    try {
      await updateBudget.mutateAsync({ id: moveFrom, planned_amount: Number((fromBudget as any).planned_amount) - val });
      await updateBudget.mutateAsync({ id: moveTo, planned_amount: Number((toBudget as any).planned_amount) + val });
      toast({ title: 'Balance transferred!', description: `${formatCurrency(val)} moved successfully.` });
      setMoveDialog(false); setMoveFrom(''); setMoveTo(''); setMoveAmount('');
    } catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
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
      <ResponsiveSheet open={showAdd} onOpenChange={setShowAdd} title="New Budget">
        <div className="space-y-4">
          <div>
            <Label className="text-xs text-muted-foreground">Category</Label>
            <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setAmount(''); }}>
              <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>
                {expenseCategories.map(c => (
                  <SelectItem key={c.id} value={c.id}><span className="flex items-center gap-2"><span>{c.icon}</span>{c.name}</span></SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Planned amount ($)</Label>
              {categoryId && (
                <button onClick={() => handleSuggestAmount(categoryId)} disabled={suggestingId === categoryId} className="flex items-center gap-1 text-xs text-primary font-medium hover:underline">
                  <Sparkles className="w-3 h-3" />{suggestingId === categoryId ? 'Calculating...' : 'Suggest based on history'}
                </button>
              )}
            </div>
            <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
          </div>
          <Button onClick={handleAdd} disabled={addBudget.isPending} className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
            {addBudget.isPending ? 'Saving...' : 'Create Budget'}
          </Button>
        </div>
      </ResponsiveSheet>

      <Dialog open={moveDialog} onOpenChange={setMoveDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader><DialogTitle>Move Balance Between Budgets</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">From which category</Label>
              <Select value={moveFrom} onValueChange={setMoveFrom}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {budgets.map((b: any) => (
                    <SelectItem key={b.id} value={b.id}>{b.category?.icon} {b.category?.name} — Available: {formatCurrency(Number(b.planned_amount) - getSpent(b.category_id))}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">To which category</Label>
              <Select value={moveTo} onValueChange={setMoveTo}>
                <SelectTrigger className="mt-1 bg-secondary border-0 h-12 rounded-xl"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {budgets.filter((b: any) => b.id !== moveFrom).map((b: any) => (
                    <SelectItem key={b.id} value={b.id}>{b.category?.icon} {b.category?.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Amount ($)</Label>
              <Input type="number" value={moveAmount} onChange={e => setMoveAmount(e.target.value)} placeholder="0.00" className="mt-1 bg-secondary border-0 h-12 rounded-xl" />
            </div>
            <Button onClick={handleMoveBalance} disabled={!moveFrom || !moveTo || !moveAmount} className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
              Transfer Balance
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
        onConfirm={async () => {
          if (deleteId) {
            try { await deleteBudget.mutateAsync(deleteId); toast({ title: 'Budget removed' }); }
            catch (e: any) { toast({ title: 'Error', description: e.message, variant: 'destructive' }); }
            setDeleteId(null);
          }
        }}
        title="Delete budget"
        description="Do you want to delete this budget? This action cannot be undone."
        isPending={deleteBudget.isPending}
      />

      {/* Template dialog */}
      <Dialog open={showTemplates} onOpenChange={setShowTemplates}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Escolher Template de Orçamento</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Distribua sua receita automaticamente por categoria. Receita base: {formatCurrency(monthlyIncome || 0)}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(Object.entries(BUDGET_TEMPLATES) as [string, typeof BUDGET_TEMPLATES.conservative][]).map(([key, t]) => (
              <Card key={key} className="cursor-pointer hover:border-primary transition-colors" onClick={() => !applyingTemplate && applyTemplate(key as any)}>
                <CardContent className="p-4 space-y-3">
                  <h4 className="font-bold">{t.name}</h4>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                  <div className="space-y-1">
                    {Object.entries(t.distribution).map(([cat, pct]) => (
                      <div key={cat} className="flex justify-between text-xs">
                        <span>{cat}</span>
                        <span className="font-medium">{pct}%</span>
                      </div>
                    ))}
                  </div>
                  {applyingTemplate && <p className="text-xs text-primary">Aplicando...</p>}
                </CardContent>
              </Card>
            ))}
          </div>
          <Button variant="outline" onClick={() => setShowTemplates(false)} className="w-full mt-2" disabled={applyingTemplate}>
            Cancelar
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );

  // ==================== DESKTOP VIEW ====================
  if (!isMobile) {
    return (
      <div className="p-6 lg:p-8 max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="mb-4">
            <h1 className="font-display text-3xl font-bold tracking-tight">Budget</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Create and track your budgets</p>
          </div>

          {/* Toolbar com filtros e botão Add new budget à direita */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Month selector */}
              <div className="flex items-center gap-2 bg-secondary border rounded-xl px-3 py-2 text-sm">
                <Calendar className="w-4 h-4" />
                <div className="scale-90 origin-left"><MonthSelector /></div>
              </div>

              {/* Status dropdown */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="bg-secondary border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none pr-8 cursor-pointer"
              >
                <option value="all">Status</option>
                <option value="on_track">On Track</option>
                <option value="attention">Need Attention</option>
              </select>

              {/* Amount dropdown */}
              <select className="bg-secondary border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 appearance-none pr-8 cursor-pointer">
                <option>Amount</option>
              </select>

              {/* Reset all */}
              <button className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
                <ArrowUpDown className="w-4 h-4" />
                <span>Reset all</span>
              </button>
            </div>

            {/* Botões no canto superior direito */}
            <div className="flex items-center gap-2">
              <Button variant="outline" className="gap-2" onClick={() => setShowTemplates(true)}>
                <Sparkles className="w-4 h-4" /> Usar Template
              </Button>
              <Button onClick={() => setShowAdd(true)} className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 px-4">
                <Plus className="w-4 h-4" /> Add new budget
              </Button>
            </div>
          </div>

          {/* Items count */}
          <div className="mt-3">
            <span className="text-xs text-muted-foreground">{filteredBudgets.length} items</span>
          </div>
        </div>

        {/* Main layout: cards (left) + sidebar (right) */}
        <div className="grid grid-cols-12 gap-6">
          {/* Budget cards (left) */}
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
                        <h3 className="font-semibold text-base">{cat?.icon} {cat?.name || 'Category'}</h3>
                        <button
                          onClick={() => startEditing(b.id, planned)}
                          className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
                        >
                          <Pencil className="w-4 h-4 text-muted-foreground" />
                        </button>
                      </div>

                      {/* Ring + amounts row */}
                      <div className="flex items-center gap-4">
                        {/* Circular progress */}
                        <div className="relative flex-shrink-0">
                          <CircularProgress
                            pct={pct}
                            size={72}
                            stroke={6}
                            color={isOnTrack ? 'hsl(var(--primary))' : '#ef4444'}
                          />
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <p className="text-[8px] text-muted-foreground leading-none">{pct.toFixed(0)}% spent</p>
                            <p className="text-xs font-semibold mt-1">
                              {showValues ? formatCurrency(spent) : '••••'}
                            </p>
                          </div>
                        </div>

                        {/* Left amount */}
                        <div className="flex-1">
                          <p className="text-xs text-muted-foreground mb-1">Left</p>
                          {isEditing ? (
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editingValue}
                              onChange={e => setEditingValue(e.target.value)}
                              onBlur={() => saveInlineEdit(b.id)}
                              onKeyDown={e => { if (e.key === 'Enter') saveInlineEdit(b.id); if (e.key === 'Escape') setEditingBudgetId(null); }}
                              className="w-full bg-secondary border border-primary/30 rounded px-2 py-1 text-2xl font-bold focus:outline-none focus:ring-2 focus:ring-primary"
                              autoFocus
                            />
                          ) : (
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-bold font-display">
                                {showValues ? formatCurrency(Math.max(0, remaining)) : '••••'}
                              </span>
                              <span className="text-sm text-muted-foreground">/{showValues ? formatCurrency(planned) : '••••'}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Status badge */}
                      <div className="mt-3">
                        {isOnTrack ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium bg-emerald-50/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                             <CheckCircle2 className="w-3 h-3" /> on track
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium bg-amber-50/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                             <AlertTriangle className="w-3 h-3" /> need attention
                          </span>
                        )}
                      </div>

                      {/* Delete on hover */}
                      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => navigate(`/transactions?category=${b.category_id}`)} className="p-1 rounded-lg hover:bg-secondary">
                          <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                        <button onClick={() => setDeleteId(b.id)} className="p-1 rounded-lg hover:bg-destructive/10">
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : budgets.length === 0 ? (
              <div className="bg-card rounded-2xl border p-12 text-center">
                <PieChart className="w-16 h-16 mx-auto mb-4 text-primary/20" />
                 <h3 className="text-lg font-semibold mb-1">No budgets defined</h3>
                 <p className="text-sm text-muted-foreground mb-6">Set limits for your categories and control your spending</p>
                 <Button onClick={() => setShowAdd(true)} className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2">
                   <Plus className="w-4 h-4" /> Add new budget
                 </Button>
              </div>
            ) : (
              <div className="bg-card rounded-2xl border p-8 text-center text-muted-foreground">
                <p className="text-sm">No budgets match the filter</p>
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
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-base">Monthly budget</h3>
                <button className="p-1.5 rounded-lg hover:bg-secondary">
                  <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              <div className="mb-1">
                <span className="text-3xl font-bold font-display">
                  {showValues ? formatCurrency(totalPlanned) : '••••'}
                </span>
              </div>

              {overallPct < 80 ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium bg-emerald-50/10 px-2.5 py-1 rounded-full border border-emerald-500/20 mb-4">
                  <CheckCircle2 className="w-3 h-3" /> on track
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium bg-amber-50/10 px-2.5 py-1 rounded-full border border-amber-500/20 mb-4">
                  <AlertTriangle className="w-3 h-3" /> attention
                </span>
              )}

              {/* Gauge chart semi-circular - EXATAMENTE como na imagem */}
              <div className="relative flex justify-center mt-6 mb-4">
                <svg width="200" height="120" viewBox="0 0 200 120">
                  {/* Background arc - arco cinza claro */}
                  <path
                    d="M 10 110 A 90 90 0 0 1 190 110"
                    fill="none" stroke="hsl(var(--muted))" strokeWidth="16" strokeLinecap="round"
                  />
                  {/* Progress arc - arco roxo */}
                  <path
                    d="M 10 110 A 90 90 0 0 1 190 110"
                    fill="none" stroke="hsl(var(--primary))" strokeWidth="16" strokeLinecap="round"
                    strokeDasharray="283"
                    strokeDashoffset={283 - (283 * overallPct) / 100}
                    className="transition-all duration-1000"
                  />
                </svg>
                
                {/* Labels sobre o gauge */}
                <div className="absolute bottom-4 right-8 text-right">
                  <p className="text-[10px] text-muted-foreground">{(100 - overallPct).toFixed(0)}% left</p>
                  <p className="text-sm font-semibold">{showValues ? formatCurrency(totalPlanned - totalSpent) : '••••'}</p>
                </div>
              </div>

              {/* Spent amount centered */}
              <div className="text-center mt-2">
                <p className="text-xs text-muted-foreground mb-1">{overallPct.toFixed(0)}% spent</p>
                <span className="text-2xl font-bold font-display">
                  {showValues ? formatCurrency(totalSpent) : '••••'}
                </span>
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
                 <h3 className="font-semibold text-base">Most expenses</h3>
                 <select className="text-xs bg-secondary border rounded-lg px-2 py-1.5 text-muted-foreground cursor-pointer">
                   <option>This month</option>
                 </select>
              </div>

              <div className="space-y-3">
                {mostExpenses.map((exp, idx) => {
                  // Variação percentual (placeholder - em produção calcularia mês anterior)
                  const pctChange = ((exp.amount / (totalExpenses / mostExpenses.length)) - 1) * 100;
                  const isPositive = pctChange >= 0;
                  return (
                    <div key={idx} className="flex items-center justify-between py-1">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm">{exp.icon}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{showValues ? formatCurrency(exp.amount) : '••••'}</p>
                          <p className="text-xs text-muted-foreground truncate">{exp.name}</p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium px-2 py-1 rounded-full ${isPositive ? 'text-red-600 bg-red-50/10' : 'text-emerald-600 bg-emerald-50/10'} flex-shrink-0`}>
                        {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {isPositive ? '↑' : '↓'} {Math.abs(pctChange).toFixed(1)}%
                      </span>
                    </div>
                  );
                })}
                {mostExpenses.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-4">No expenses this month</p>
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
          <h1 className="font-display text-2xl font-bold">Budget</h1>
          <div className="flex items-center gap-2">
            {budgets.length > 1 && (
              <Button onClick={() => setMoveDialog(true)} size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs">
                <ArrowRightLeft className="w-3.5 h-3.5" /> Move
              </Button>
            )}
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5 text-xs" onClick={() => setShowTemplates(true)}>
              <Sparkles className="w-3.5 h-3.5" /> Template
            </Button>
            <Button onClick={handleCopyFromPrevious} disabled={copying} size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs">
              <CopyPlus className="w-3.5 h-3.5" /> {copying ? 'Copying...' : 'Copy Previous'}
            </Button>
            <Button onClick={() => setShowAdd(true)} size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
              <Plus className="w-4 h-4 mr-1" /> New
            </Button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-3 mb-5">
          <MonthSelector />
        </div>

        {budgets.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-4 mb-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Total Consumption</span>
              <span className="text-sm text-muted-foreground">
                {showValues ? formatCurrency(totalSpent) : '••••'} / {showValues ? formatCurrency(totalPlanned) : '••••'}
              </span>
            </div>
            <div className="h-3 bg-secondary rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${overallPct}%` }} transition={{ duration: 1 }}
                className={`h-full rounded-full ${overallPct > 90 ? 'bg-expense' : overallPct > 70 ? 'bg-warning' : 'bg-income'}`} />
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-right">{overallPct.toFixed(0)}% used</p>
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
                    <span className="font-medium text-sm">{cat?.name || 'Category'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => navigate(`/transactions?category=${b.category_id}`)} className="p-1 rounded-lg hover:bg-secondary" title="View transactions">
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
                      <button onClick={() => startEditing(b.id, planned)} className="hover:text-primary hover:underline cursor-pointer transition-colors" title="Click to edit">
                        {formatCurrency(planned)}
                      </button>
                    )}
                  </span>
                  <div className="text-right">
                    <span className={`text-xs font-medium ${remaining >= 0 ? 'text-income' : 'text-expense'}`}>
                      {showValues ? (remaining >= 0 ? `Left ${formatCurrency(remaining)}` : `Exceeded ${formatCurrency(Math.abs(remaining))}`) : '••••'}
                    </span>
                    {remaining > 0 && isCurrentMonth && (
                      <p className="text-[10px] text-muted-foreground">{showValues ? `${formatCurrency(dailyRemaining)}/day remaining` : '••••'}</p>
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
            <p className="text-sm">No budgets defined</p>
            <p className="text-xs mt-1">Set limits to control your spending</p>
          </div>
        )}
      </div>

      {renderDialogs()}
    </div>
  );
};

export default BudgetsPage;

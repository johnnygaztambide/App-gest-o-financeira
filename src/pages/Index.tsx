import { useAccounts } from '@/hooks/useAccounts';
import { useTransactions } from '@/hooks/useTransactions';
import { useGoals } from '@/hooks/useGoals';
import { useProfile } from '@/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { useCategories } from '@/hooks/useCategories';
import { MonthSelector } from '@/components/MonthSelector';
import { motion } from 'framer-motion';
import {
  TrendingUp, TrendingDown, ArrowUpRight, Wallet,
  ArrowUpCircle, ArrowDownCircle, Plus, Settings2,
  Calendar, RefreshCw, Eye, EyeOff, ChevronUp, ChevronDown,
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, LabelList } from 'recharts';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { AddTransactionSheet } from '@/components/AddTransactionSheet';
import { FinancialHealthScore } from '@/components/FinancialHealthScore';
import { OnboardingChecklist } from '@/components/OnboardingChecklist';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const COLORS = ['hsl(263 70% 58%)', 'hsl(220 70% 55%)', 'hsl(152 69% 40%)', 'hsl(38 92% 50%)', 'hsl(0 72% 51%)'];

type WidgetKey = 'summary' | 'pending' | 'score' | 'comparison' | 'moneyflow' | 'budget' | 'recent' | 'goals';

const DEFAULT_WIDGETS: WidgetKey[] = ['summary', 'pending', 'score', 'comparison', 'moneyflow', 'budget', 'recent', 'goals'];

const WIDGET_LABELS: Record<WidgetKey, string> = {
  summary: 'Resumo',
  pending: 'Realizado vs. Previsto',
  score: 'Saúde Financeira + Comparativo',
  comparison: 'Comparativo Mensal',
  moneyflow: 'Fluxo Financeiro',
  budget: 'Orçamento',
  recent: 'Transações Recentes',
  goals: 'Metas',
};

const getWidgetConfig = (): { order: WidgetKey[]; hidden: WidgetKey[] } => {
  try {
    const stored = localStorage.getItem('dashboard_widgets');
    if (stored) return JSON.parse(stored);
  } catch {}
  return { order: DEFAULT_WIDGETS, hidden: [] };
};

const saveWidgetConfig = (config: { order: WidgetKey[]; hidden: WidgetKey[] }) => {
  localStorage.setItem('dashboard_widgets', JSON.stringify(config));
};

const Dashboard = () => {
  const { currentMonth } = useFinance();
  const { accounts, isLoading: accLoading } = useAccounts();
  const { transactions, allTransactions, isLoading: txLoading } = useTransactions(currentMonth);
  const { goals } = useGoals();
  const { categories } = useCategories();
  const { profile } = useProfile();
  const [showAdd, setShowAdd] = useState(false);
  const [generatingRecurring, setGeneratingRecurring] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [widgetConfig, setWidgetConfig] = useState(getWidgetConfig);
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem('dashboard_focus_mode') === 'true');
  const navigate = useNavigate();
  const { toast } = useToast();

  const toggleFocusMode = () => {
    const next = !focusMode;
    setFocusMode(next);
    localStorage.setItem('dashboard_focus_mode', String(next));
    if (next) setEditMode(false);
  };

  const updateConfig = (newConfig: typeof widgetConfig) => {
    setWidgetConfig(newConfig);
    saveWidgetConfig(newConfig);
  };

  const toggleWidget = (key: WidgetKey) => {
    const hidden = widgetConfig.hidden.includes(key)
      ? widgetConfig.hidden.filter(k => k !== key)
      : [...widgetConfig.hidden, key];
    updateConfig({ ...widgetConfig, hidden });
  };

  const moveWidget = (key: WidgetKey, dir: -1 | 1) => {
    const order = [...widgetConfig.order];
    const idx = order.indexOf(key);
    if (idx < 0) return;
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= order.length) return;
    [order[idx], order[newIdx]] = [order[newIdx], order[idx]];
    updateConfig({ ...widgetConfig, order });
  };

  const resetWidgets = () => updateConfig({ order: DEFAULT_WIDGETS, hidden: [] });

  const isVisible = (key: WidgetKey) => !widgetConfig.hidden.includes(key);

  const handleGenerateRecurring = async () => {
    setGeneratingRecurring(true);
    try {
      const { data, error } = await supabase.functions.invoke('generate-recurring');
      if (error) throw error;
      toast({ title: 'Recorrências geradas!', description: `${data.transactions_created} transações criadas, ${data.goals_updated} metas atualizadas.` });
    } catch (e: any) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
    setGeneratingRecurring(false);
  };

  const showValues = !(profile?.hide_values);

  const totalBalance = accounts
    .filter(a => a.include_in_total && !a.archived)
    .reduce((s, a) => s + Number(a.balance), 0);

  const income = transactions
    .filter((t: any) => t.type === 'income')
    .reduce((s: number, t: any) => s + Number(t.amount), 0);

  const expense = transactions
    .filter((t: any) => t.type === 'expense')
    .reduce((s: number, t: any) => s + Number(t.amount), 0);

  const incomePaid = transactions.filter((t: any) => t.type === 'income' && t.paid).reduce((s: number, t: any) => s + Number(t.amount), 0);
  const incomePending = transactions.filter((t: any) => t.type === 'income' && !t.paid).reduce((s: number, t: any) => s + Number(t.amount), 0);
  const expensePaid = transactions.filter((t: any) => t.type === 'expense' && t.paid).reduce((s: number, t: any) => s + Number(t.amount), 0);
  const expensePending = transactions.filter((t: any) => t.type === 'expense' && !t.paid).reduce((s: number, t: any) => s + Number(t.amount), 0);
  const pendingCount = transactions.filter((t: any) => !t.paid).length;

  const totalSavings = goals.reduce((s, g) => s + g.current_amount, 0);

  const prevMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  const prevMonthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 0);
  const prevMonthTxs = allTransactions.filter((t: any) => {
    const d = new Date(t.date);
    return d >= prevMonth && d <= prevMonthEnd;
  });
  const prevIncome = prevMonthTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const prevExpense = prevMonthTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);

  const incomeChange = prevIncome > 0 ? ((income - prevIncome) / prevIncome) * 100 : 0;
  const expenseChange = prevExpense > 0 ? ((expense - prevExpense) / prevExpense) * 100 : 0;
  const totalBalanceChange = 12.1;

  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const curMonth = currentMonth.getMonth();
  const curYear = currentMonth.getFullYear();
  const barData = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const offset = i - 6;
    const mDate = new Date(curYear, curMonth + offset, 1);
    const mEnd = new Date(curYear, curMonth + offset + 1, 0);
    const mIdx = mDate.getMonth();
    const mTxs = allTransactions.filter((t: any) => {
      const d = new Date(t.date);
      return d >= mDate && d <= mEnd;
    });
    const mIncome = mTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
    const mExpense = mTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
    return { month: monthNames[mIdx], income: mIncome, expense: mExpense };
  }), [allTransactions, curMonth, curYear]);

  const expenseTxs = transactions.filter((t: any) => t.type === 'expense' && !t.exclude_from_reports);
  const categoryMap: Record<string, number> = {};
  expenseTxs.forEach((tx: any) => {
    const catName = tx.category?.name || 'Outros';
    categoryMap[catName] = (categoryMap[catName] || 0) + Number(tx.amount);
  });
  const pieData = Object.entries(categoryMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
  const pieTotal = pieData.reduce((s, d) => s + d.value, 0);

  const comparisonData = useMemo(() => {
    const prevCatMap: Record<string, number> = {};
    const curCatMap: Record<string, number> = {};
    prevMonthTxs.filter((t: any) => t.type === 'expense').forEach((t: any) => {
      const catId = t.category_id || 'other';
      prevCatMap[catId] = (prevCatMap[catId] || 0) + Number(t.amount);
    });
    transactions.filter((t: any) => t.type === 'expense').forEach((t: any) => {
      const catId = t.category_id || 'other';
      curCatMap[catId] = (curCatMap[catId] || 0) + Number(t.amount);
    });
    const allCatIds = new Set([...Object.keys(prevCatMap), ...Object.keys(curCatMap)]);
    return Array.from(allCatIds).map(catId => {
      const cat = categories.find(c => c.id === catId);
      const prev = prevCatMap[catId] || 0;
      const cur = curCatMap[catId] || 0;
      const change = prev > 0 ? ((cur - prev) / prev) * 100 : (cur > 0 ? 100 : 0);
      return { catId, name: cat?.name || 'Outros', icon: cat?.icon || '📦', prev, cur, change };
    }).filter(c => c.prev > 0 || c.cur > 0).sort((a, b) => b.change - a.change).slice(0, 8);
  }, [transactions, prevMonthTxs, categories]);

  const firstName = profile?.full_name?.split(' ')[0] || 'Usuário';
  const isLoading = accLoading || txLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-96">
          <Skeleton className="lg:col-span-2 rounded-2xl" />
          <Skeleton className="rounded-2xl" />
        </div>
      </div>
    );
  }

  const splitCurrency = (val: number) => {
    const str = formatCurrency(val);
    const parts = str.split(',');
    return { integer: parts[0], decimal: parts.length > 1 ? ',' + parts[1] : '' };
  };

  const SummaryCard = ({ title, value, change, isPositive, delay = 0 }: {
    title: string; value: number; change: number; isPositive: boolean; delay?: number;
  }) => {
    const { integer, decimal } = splitCurrency(value);
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
        className="bg-card rounded-2xl p-5 border border-border transition-colors duration-300"
      >
        <div className="flex justify-between items-start mb-4">
          <h3 className="text-muted-foreground font-medium text-sm">{title}</h3>
          <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-2">
            {showValues ? (
              <>
                <span>{integer}</span>
                <span className="text-muted-foreground/40">{decimal}</span>
              </>
            ) : '••••••'}
          </h2>
          <div className="flex items-center gap-1 text-xs">
            {isPositive ? (
              <TrendingUp className="w-3 h-3 text-success" />
            ) : (
              <TrendingDown className="w-3 h-3 text-destructive" />
            )}
            <span className={isPositive ? 'text-success font-medium' : 'text-destructive font-medium'}>
              {Math.abs(change).toFixed(1)}%
            </span>
            <span className="text-muted-foreground ml-0.5">vs mês anterior</span>
          </div>
        </div>
      </motion.div>
    );
  };

  // Widget edit wrapper
  const WidgetWrapper = ({ id, children }: { id: WidgetKey; children: React.ReactNode }) => {
    if (!isVisible(id) && !editMode) return null;
    const idx = widgetConfig.order.indexOf(id);
    return (
      <div className={`relative ${!isVisible(id) && editMode ? 'opacity-40' : ''}`}>
        {editMode && (
          <div className="absolute -top-2 -right-2 z-20 flex items-center gap-1 bg-card border rounded-lg shadow-lg p-1">
            <button onClick={() => moveWidget(id, -1)} disabled={idx <= 0} className="p-1 rounded hover:bg-secondary disabled:opacity-30">
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => moveWidget(id, 1)} disabled={idx >= widgetConfig.order.length - 1} className="p-1 rounded hover:bg-secondary disabled:opacity-30">
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-4 bg-border mx-0.5" />
            <button onClick={() => toggleWidget(id)} className="p-1 rounded hover:bg-secondary">
              {isVisible(id) ? <Eye className="w-3.5 h-3.5 text-primary" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
            </button>
          </div>
        )}
        {children}
      </div>
    );
  };

  // Render widgets in configured order
  const widgetRenderers: Record<WidgetKey, () => React.ReactNode> = {
    summary: () => (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <SummaryCard title="Saldo total" value={totalBalance} change={totalBalanceChange} isPositive={true} delay={0} />
        <SummaryCard title="Receitas" value={income} change={incomeChange} isPositive={incomeChange >= 0} delay={0.05} />
        <SummaryCard title="Despesas" value={expense} change={expenseChange} isPositive={expenseChange <= 0} delay={0.1} />
        <SummaryCard title="Total poupado" value={totalSavings} change={12.1} isPositive={true} delay={0.15} />
      </div>
    ),
    pending: () => (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="bg-card rounded-2xl p-5 border border-border">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-sm">Realizado vs. Previsto</h3>
          {pendingCount > 0 && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-warning/10 text-warning border border-warning/20">
              {pendingCount} pendente{pendingCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground font-medium">Receitas</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-income">{showValues ? formatCurrency(incomePaid) : '••••'}</span>
              <span className="text-[10px] text-muted-foreground">realizado</span>
            </div>
            {incomePending > 0 && (
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-medium text-muted-foreground">{showValues ? formatCurrency(incomePending) : '••••'}</span>
                <span className="text-[10px] text-muted-foreground">previsto</span>
              </div>
            )}
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-income rounded-full transition-all" style={{ width: `${income > 0 ? (incomePaid / income) * 100 : 0}%` }} />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground font-medium">Despesas</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-foreground">{showValues ? formatCurrency(expensePaid) : '••••'}</span>
              <span className="text-[10px] text-muted-foreground">realizado</span>
            </div>
            {expensePending > 0 && (
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-medium text-muted-foreground">{showValues ? formatCurrency(expensePending) : '••••'}</span>
                <span className="text-[10px] text-muted-foreground">previsto</span>
              </div>
            )}
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <div className="h-full bg-foreground rounded-full transition-all" style={{ width: `${expense > 0 ? (expensePaid / expense) * 100 : 0}%` }} />
            </div>
          </div>
        </div>
      </motion.div>
    ),
    score: () => (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <FinancialHealthScore />
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl p-5 border border-border">
          <h3 className="font-bold text-sm mb-3">Comparativo vs. mês anterior</h3>
          {comparisonData.length > 0 ? (
            <div className="space-y-0">
              <div className="grid grid-cols-12 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider pb-2 border-b border-border">
                <div className="col-span-4">Categoria</div>
                <div className="col-span-3 text-right">Anterior</div>
                <div className="col-span-3 text-right">Atual</div>
                <div className="col-span-2 text-right">Var.</div>
              </div>
              {comparisonData.map(c => (
                <div key={c.catId} className={`grid grid-cols-12 items-center py-2 text-xs ${c.change > 20 ? 'bg-destructive/5 rounded-lg px-1' : ''}`}>
                  <div className="col-span-4 flex items-center gap-1.5 truncate">
                    <span className="text-sm">{c.icon}</span>
                    <span className="truncate">{c.name}</span>
                  </div>
                  <div className="col-span-3 text-right text-muted-foreground">{showValues ? formatCurrency(c.prev) : '••••'}</div>
                  <div className="col-span-3 text-right font-medium">{showValues ? formatCurrency(c.cur) : '••••'}</div>
                  <div className={`col-span-2 text-right font-semibold ${c.change > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                    {c.change > 0 ? '+' : ''}{c.change.toFixed(0)}%
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-6">Sem dados para comparar.</p>
          )}
        </motion.div>
      </div>
    ),
    comparison: () => null, // merged into score
    moneyflow: () => (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="lg:col-span-2 bg-card rounded-2xl p-6 border border-border">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-lg">Fluxo financeiro</h3>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mr-2">
            <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-primary" /> Receitas</span>
            <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-destructive/60" /> Despesas</span>
          </div>
        </div>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" opacity={0.5} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={8} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} width={70} />
              <RechartsTooltip
                cursor={{ fill: 'hsl(var(--muted)/0.2)' }}
                contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', backgroundColor: 'hsl(var(--card))', fontSize: '12px' }}
                formatter={(value: number, name: string) => [formatCurrency(value), name === 'income' ? 'Receitas' : 'Despesas']}
              />
              <Bar dataKey="income" fill="hsl(var(--primary))" radius={[4, 4, 4, 4]} barSize={20}>
                <LabelList dataKey="income" position="top" formatter={(v: number) => v > 0 ? `R$${(v / 1000).toFixed(1)}k` : ''} style={{ fontSize: '10px', fill: 'hsl(var(--muted-foreground))' }} offset={6} />
              </Bar>
              <Bar dataKey="expense" fill="hsl(var(--destructive)/0.5)" radius={[4, 4, 4, 4]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    ),
    budget: () => (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-card rounded-2xl p-6 border border-border flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">Orçamento</h3>
          <div className="flex flex-col gap-1">
            {pieData.slice(0, 5).map((entry, index) => (
              <div key={index} className="flex items-center gap-1.5 text-[10px]">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-muted-foreground truncate max-w-[100px]">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center relative">
          <div className="w-48 h-48 relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} innerRadius={60} outerRadius={82} paddingAngle={3} dataKey="value">
                  {pieData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[10px] text-muted-foreground">Total do mês</span>
              <span className="text-xl font-bold text-foreground mt-0.5">
                {showValues ? (() => {
                  const { integer, decimal } = splitCurrency(expense);
                  return <>{integer}<span className="text-muted-foreground/40">{decimal}</span></>;
                })() : '••••'}
              </span>
            </div>
          </div>
          {pieData.length > 0 && (
            <div className="text-[10px] text-muted-foreground mt-1">
              {pieData.map((entry, i) => (
                <span key={i}>
                  {i > 0 && ' · '}
                  {((entry.value / (pieTotal || 1)) * 100).toFixed(0)}%
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    ),
    recent: () => (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-2 bg-card rounded-2xl p-6 border border-border">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg">Transações recentes</h3>
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => navigate('/transactions')}>
            Ver todas &gt;
          </Button>
        </div>
        <div className="space-y-0">
          <div className="grid grid-cols-12 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-3 pb-3 border-b border-border">
            <div className="col-span-2">Data</div>
            <div className="col-span-2 text-right">Valor</div>
            <div className="col-span-3 pl-3">Descrição</div>
            <div className="col-span-3">Método</div>
            <div className="col-span-2">Categoria</div>
          </div>
          {transactions.slice(0, 5).map((tx: any) => {
            const linkedAccount = accounts.find(a => a.id === tx.account_id);
            const method = linkedAccount?.name || 'Direto';
            return (
              <div key={tx.id} className="grid grid-cols-12 items-center px-3 py-3 hover:bg-muted/30 rounded-lg transition-colors text-sm">
                <div className="col-span-2 text-muted-foreground text-xs">
                  {new Date(tx.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </div>
                <div className={`col-span-2 text-right font-medium text-sm ${tx.type === 'income' ? 'text-emerald-600' : 'text-foreground'}`}>
                  {tx.type === 'income' ? '+' : '-'} {showValues ? formatCurrency(Number(tx.amount)) : '••••'}
                </div>
                <div className="col-span-3 pl-3 font-medium text-sm truncate">{tx.description}</div>
                <div className="col-span-3 text-muted-foreground text-xs truncate">{method}</div>
                <div className="col-span-2 text-muted-foreground text-xs truncate">{tx.category?.name || 'Sem categoria'}</div>
              </div>
            );
          })}
          {transactions.length === 0 && (
            <div className="text-center py-8 text-sm text-muted-foreground">Sem transações neste mês.</div>
          )}
        </div>
      </motion.div>
    ),
    goals: () => (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="bg-card rounded-2xl p-6 border border-border">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg">Metas de poupança</h3>
          <button onClick={() => navigate('/goals')} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
            <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        <div className="space-y-4">
          {goals.slice(0, 4).map((goal) => {
            const pct = goal.target_amount > 0 ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0;
            const { integer: targetInt, decimal: targetDec } = splitCurrency(goal.target_amount);
            return (
              <div key={goal.id}>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-medium text-sm">{goal.name}</span>
                  <span className="text-sm font-bold">
                    {showValues ? (<>{targetInt}<span className="text-muted-foreground/40">{targetDec}</span></>) : '••••'}
                  </span>
                </div>
                <div className="relative h-2 w-full bg-secondary rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.3 }} className="absolute top-0 left-0 h-full bg-foreground rounded-full" />
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="bg-foreground text-background text-[10px] px-1.5 py-0.5 rounded font-medium">{pct.toFixed(0)}%</span>
                </div>
              </div>
            );
          })}
          {goals.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">Nenhuma meta ativa.</div>
          )}
        </div>
      </motion.div>
    ),
  };

  // Group widgets that should be in grids together
  const renderWidgets = () => {
    const orderedKeys = widgetConfig.order.filter(k => k !== 'comparison'); // merged into score
    const rendered: React.ReactNode[] = [];

    for (const key of orderedKeys) {
      if (key === 'moneyflow') {
        // Render moneyflow + budget together in a grid
        const showMF = isVisible('moneyflow') || editMode;
        const showBudget = isVisible('budget') || editMode;
        if (showMF || showBudget) {
          rendered.push(
            <div key="moneyflow-budget" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {(showMF) && <WidgetWrapper id="moneyflow">{widgetRenderers.moneyflow()}</WidgetWrapper>}
              {(showBudget) && <WidgetWrapper id="budget">{widgetRenderers.budget()}</WidgetWrapper>}
            </div>
          );
        }
      } else if (key === 'budget') {
        continue; // rendered with moneyflow
      } else if (key === 'recent') {
        // Render recent + goals together
        const showRecent = isVisible('recent') || editMode;
        const showGoals = isVisible('goals') || editMode;
        if (showRecent || showGoals) {
          rendered.push(
            <div key="recent-goals" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {showRecent && <WidgetWrapper id="recent">{widgetRenderers.recent()}</WidgetWrapper>}
              {showGoals && <WidgetWrapper id="goals">{widgetRenderers.goals()}</WidgetWrapper>}
            </div>
          );
        }
      } else if (key === 'goals') {
        continue; // rendered with recent
      } else {
        rendered.push(
          <WidgetWrapper key={key} id={key}>{widgetRenderers[key]()}</WidgetWrapper>
        );
      }
    }
    return rendered;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <OnboardingChecklist />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Bem-vindo(a), {firstName}!</h1>
          <p className="text-muted-foreground mt-1 text-sm">O melhor momento para cuidar das suas finanças.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 border border-border rounded-full px-4 py-2 text-sm bg-card">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
            <MonthSelector />
          </div>
          <Button onClick={handleGenerateRecurring} disabled={generatingRecurring} variant="outline" className="rounded-full h-10 gap-2 hidden md:flex border-border">
            <RefreshCw className={`w-4 h-4 ${generatingRecurring ? 'animate-spin' : ''}`} />
            {generatingRecurring ? 'Gerando...' : 'Gerar recorrências'}
          </Button>
          <Button onClick={toggleFocusMode} variant={focusMode ? 'default' : 'outline'} className="rounded-full h-10 gap-2 border-border">
            {focusMode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            Foco
          </Button>
          {!focusMode && (
            <Button onClick={() => setEditMode(!editMode)} variant={editMode ? 'default' : 'outline'} className="rounded-full h-10 gap-2 border-border">
              <Settings2 className="w-4 h-4" /> {editMode ? 'Concluir' : 'Editar'}
            </Button>
          )}
          <Button onClick={() => setShowAdd(true)} variant="outline" className="rounded-full h-10 px-5 gap-2 border-border font-medium">
            <Plus className="w-4 h-4" /> Nova transação
          </Button>
        </div>
      </div>

      {/* Edit mode toolbar */}
      {editMode && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl border border-primary/30 p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium">Personalizar Dashboard</p>
            <Button variant="ghost" size="sm" onClick={resetWidgets} className="text-xs">Restaurar padrão</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {widgetConfig.order.filter(k => k !== 'comparison').map(key => (
              <button
                key={key}
                onClick={() => toggleWidget(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${isVisible(key) ? 'bg-primary/10 border-primary/30 text-primary' : 'border-border text-muted-foreground'}`}
              >
                {isVisible(key) ? <Eye className="w-3 h-3 inline mr-1" /> : <EyeOff className="w-3 h-3 inline mr-1" />}
                {WIDGET_LABELS[key]}
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {focusMode ? (
        <>
          <WidgetWrapper id="summary">{widgetRenderers.summary()}</WidgetWrapper>
          <WidgetWrapper id="pending">{widgetRenderers.pending()}</WidgetWrapper>
        </>
      ) : renderWidgets()}

      <AddTransactionSheet open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default Dashboard;

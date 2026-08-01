import { useState, useCallback } from 'react';
import React from 'react';
import { PillBar } from '@/shared/components/PillBar';
import { motion, Reorder } from 'framer-motion';
import {
  LayoutGrid, GripVertical, X, Plus, Eye, EyeOff,
  TrendingUp, TrendingDown, DollarSign, Target,
  CreditCard, PiggyBank, BarChart3, Calendar,
  Zap, RefreshCw, Settings2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { formatCurrency } from '@/lib/format';
import { useFinance } from '@/contexts/FinanceContext';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

// ─── Widget definitions ───────────────────────────────────────────────────────

export type WidgetId =
  | 'balance_summary'
  | 'income_expense_chart'
  | 'top_categories'
  | 'goals_progress'
  | 'budget_overview'
  | 'recent_transactions'
  | 'net_worth'
  | 'quick_stats';

interface WidgetDef {
  id: WidgetId;
  title: string;
  description: string;
  icon: React.ElementType;
  size: 'sm' | 'md' | 'lg'; // sm=1col, md=2col, lg=full
}

const WIDGET_CATALOG: WidgetDef[] = [
  { id: 'balance_summary',       title: 'Resumo de Saldo',        description: 'Saldo total de todas as contas',          icon: DollarSign,  size: 'sm' },
  { id: 'income_expense_chart',  title: 'Receitas vs Despesas',   description: 'Gráfico dos últimos 6 meses',             icon: BarChart3,   size: 'lg' },
  { id: 'top_categories',        title: 'Top Categorias',         description: 'Maiores gastos por categoria',            icon: TrendingDown,size: 'md' },
  { id: 'goals_progress',        title: 'Progresso das Metas',    description: 'Status das suas metas financeiras',       icon: Target,      size: 'md' },
  { id: 'budget_overview',       title: 'Visão de Orçamentos',    description: 'Orçamentos do mês atual',                 icon: PiggyBank,   size: 'md' },
  { id: 'recent_transactions',   title: 'Últimas Transações',     description: 'As 5 transações mais recentes',           icon: CreditCard,  size: 'md' },
  { id: 'net_worth',             title: 'Patrimônio Líquido',     description: 'Ativos menos passivos',                   icon: TrendingUp,  size: 'sm' },
  { id: 'quick_stats',           title: 'Estatísticas Rápidas',   description: 'Métricas do mês em cards',                icon: Zap,         size: 'sm' },
];

const DEFAULT_LAYOUT: WidgetId[] = [
  'balance_summary',
  'quick_stats',
  'income_expense_chart',
  'top_categories',
  'goals_progress',
  'recent_transactions',
];

const STORAGE_KEY = 'tyrion_dashboard_layout';

function loadLayout(): WidgetId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return DEFAULT_LAYOUT;
}

function saveLayout(layout: WidgetId[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(layout)); } catch {}
}

// ─── Individual Widgets ───────────────────────────────────────────────────────

function BalanceSummaryWidget() {
  const { accounts } = useAccounts();
  const total = accounts.filter(a => a.include_in_total).reduce((s, a) => s + Number(a.balance), 0);
  return (
    <div className="text-center py-2">
      <p className="text-xs text-muted-foreground mb-1">Saldo Total</p>
      <p className={`text-3xl font-bold ${total >= 0 ? 'text-income' : 'text-expense'}`}>
        {formatCurrency(total)}
      </p>
      <p className="text-xs text-muted-foreground mt-1">{accounts.length} conta(s)</p>
    </div>
  );
}

function QuickStatsWidget() {
  const { currentMonth } = useFinance();
  const { allTransactions } = useTransactions(currentMonth);
  const income = allTransactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = allTransactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expense;
  return (
    <div className="grid grid-cols-3 gap-2">
      {[
        { label: 'Receitas', value: income, color: 'text-income' },
        { label: 'Despesas', value: expense, color: 'text-expense' },
        { label: 'Saldo', value: balance, color: balance >= 0 ? 'text-income' : 'text-expense' },
      ].map(s => (
        <div key={s.label} className="text-center p-2 rounded-xl bg-muted/40">
          <p className={`text-sm font-bold ${s.color}`}>{formatCurrency(s.value)}</p>
          <p className="text-xs text-muted-foreground">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

function IncomeExpenseChartWidget() {
  const { allTransactions } = useTransactions();
  const monthNames = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const now = new Date();
  const data = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const m = d.getMonth(); const y = d.getFullYear();
    const txs = allTransactions.filter(t => {
      const td = new Date(t.date);
      return td.getMonth() === m && td.getFullYear() === y;
    });
    return {
      month: monthNames[m],
      income: txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
      expense: txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0),
    };
  });
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey="month" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false}
          tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : String(v)} />
        <Tooltip
          formatter={(v: number, name: string) => [formatCurrency(v), name === 'income' ? 'Receita' : 'Despesa']}
          contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8 }}
        />
        <Bar dataKey="income" barSize={24} shape={<PillBar barColor="hsl(var(--income))" />} />
        <Bar dataKey="expense" barSize={24} shape={<PillBar barColor="hsl(var(--expense))" />} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function TopCategoriesWidget() {
  const { currentMonth } = useFinance();
  const { allTransactions } = useTransactions(currentMonth);
  const catMap: Record<string, number> = {};
  allTransactions.filter(t => t.type === 'expense').forEach(t => {
    const key = (t as any).categories?.name ?? 'Outros';
    catMap[key] = (catMap[key] ?? 0) + Number(t.amount);
  });
  const top = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const max = top[0]?.[1] ?? 1;
  return (
    <div className="space-y-2">
      {top.map(([name, value]) => (
        <div key={name} className="space-y-0.5">
          <div className="flex items-center justify-between text-xs">
            <span className="truncate">{name}</span>
            <span className="font-medium text-expense ml-2">{formatCurrency(value)}</span>
          </div>
          <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
            <div className="h-full bg-expense/60 rounded-full" style={{ width: `${(value/max)*100}%` }} />
          </div>
        </div>
      ))}
      {top.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Sem dados</p>}
    </div>
  );
}

function GoalsProgressWidget() {
  const { goals } = useGoals();
  const top = goals.slice(0, 3);
  return (
    <div className="space-y-2">
      {top.map(g => {
        const pct = Math.min((Number(g.current_amount) / Number(g.target_amount)) * 100, 100);
        return (
          <div key={g.id} className="space-y-0.5">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate">{g.icon} {g.name}</span>
              <span className="font-medium ml-2">{pct.toFixed(0)}%</span>
            </div>
            <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: g.color }} />
            </div>
          </div>
        );
      })}
      {top.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Nenhuma meta criada</p>}
    </div>
  );
}

function RecentTransactionsWidget() {
  const { allTransactions } = useTransactions();
  const recent = [...allTransactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);
  return (
    <div className="space-y-1.5">
      {recent.map(t => (
        <div key={t.id} className="flex items-center gap-2 text-xs">
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${t.type === 'income' ? 'bg-income' : 'bg-expense'}`} />
          <span className="flex-1 truncate text-muted-foreground">{t.description}</span>
          <span className={`font-medium flex-shrink-0 ${t.type === 'income' ? 'text-income' : 'text-expense'}`}>
            {t.type === 'income' ? '+' : '-'}{formatCurrency(Number(t.amount))}
          </span>
        </div>
      ))}
      {recent.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Sem transações</p>}
    </div>
  );
}

function NetWorthWidget() {
  const { accounts } = useAccounts();
  const assets = accounts.filter(a => Number(a.balance) > 0).reduce((s, a) => s + Number(a.balance), 0);
  const liabilities = accounts.filter(a => Number(a.balance) < 0).reduce((s, a) => s + Math.abs(Number(a.balance)), 0);
  const net = assets - liabilities;
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">Ativos</span>
        <span className="text-income font-medium">{formatCurrency(assets)}</span>
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">Passivos</span>
        <span className="text-expense font-medium">{formatCurrency(liabilities)}</span>
      </div>
      <div className="h-px bg-border" />
      <div className="flex justify-between text-sm">
        <span className="font-semibold">Patrimônio</span>
        <span className={`font-bold ${net >= 0 ? 'text-income' : 'text-expense'}`}>{formatCurrency(net)}</span>
      </div>
    </div>
  );
}

function BudgetOverviewWidget() {
  const { currentMonth } = useFinance();
  const { budgets } = useBudgets(currentMonth);
  const { allTransactions } = useTransactions(currentMonth);
  const top = budgets.slice(0, 4);
  return (
    <div className="space-y-2">
      {top.map(b => {
        const spent = allTransactions
          .filter(t => t.type === 'expense' && t.category_id === b.category_id)
          .reduce((s, t) => s + Number(t.amount), 0);
        const pct = Math.min((spent / Number(b.planned_amount)) * 100, 100);
        return (
          <div key={b.id} className="space-y-0.5">
            <div className="flex justify-between text-xs">
              <span className="truncate text-muted-foreground">{(b as any).categories?.name ?? 'Orçamento'}</span>
              <span className={`font-medium ml-2 ${pct >= 90 ? 'text-expense' : pct >= 70 ? 'text-amber-500' : 'text-income'}`}>
                {pct.toFixed(0)}%
              </span>
            </div>
            <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${pct >= 90 ? 'bg-expense' : pct >= 70 ? 'bg-amber-500' : 'bg-income'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
      {top.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Nenhum orçamento</p>}
    </div>
  );
}

// ─── Widget renderer ──────────────────────────────────────────────────────────

function WidgetContent({ id }: { id: WidgetId }) {
  switch (id) {
    case 'balance_summary':      return <BalanceSummaryWidget />;
    case 'quick_stats':          return <QuickStatsWidget />;
    case 'income_expense_chart': return <IncomeExpenseChartWidget />;
    case 'top_categories':       return <TopCategoriesWidget />;
    case 'goals_progress':       return <GoalsProgressWidget />;
    case 'recent_transactions':  return <RecentTransactionsWidget />;
    case 'net_worth':            return <NetWorthWidget />;
    case 'budget_overview':      return <BudgetOverviewWidget />;
    default:                     return null;
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CustomDashboard() {
  const [layout, setLayout] = useState<WidgetId[]>(loadLayout);
  const [editMode, setEditMode] = useState(false);

  const handleReorder = useCallback((newOrder: WidgetId[]) => {
    setLayout(newOrder);
    saveLayout(newOrder);
  }, []);

  const removeWidget = (id: WidgetId) => {
    const next = layout.filter(w => w !== id);
    setLayout(next);
    saveLayout(next);
  };

  const addWidget = (id: WidgetId) => {
    if (layout.includes(id)) return;
    const next = [...layout, id];
    setLayout(next);
    saveLayout(next);
  };

  const resetLayout = () => {
    setLayout(DEFAULT_LAYOUT);
    saveLayout(DEFAULT_LAYOUT);
  };

  const availableToAdd = WIDGET_CATALOG.filter(w => !layout.includes(w.id));

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-5 h-5 text-primary" />
          <span className="font-semibold text-sm">Dashboard Personalizado</span>
          {editMode && (
            <Badge variant="outline" className="text-xs text-primary border-primary/30">
              Modo edição
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {editMode && (
            <Button variant="ghost" size="sm" onClick={resetLayout} className="h-8 gap-1 text-xs rounded-xl">
              <RefreshCw className="w-3.5 h-3.5" /> Resetar
            </Button>
          )}
          <Button
            variant={editMode ? 'default' : 'outline'}
            size="sm"
            onClick={() => setEditMode(v => !v)}
            className="h-8 gap-1 text-xs rounded-xl"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {editMode ? 'Concluir' : 'Personalizar'}
          </Button>
        </div>
      </div>

      {/* Add widgets panel */}
      {editMode && availableToAdd.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="p-4 rounded-2xl bg-muted/30 border border-border space-y-2"
        >
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Adicionar widgets
          </p>
          <div className="flex flex-wrap gap-2">
            {availableToAdd.map(w => {
              const Icon = w.icon;
              return (
                <button
                  key={w.id}
                  onClick={() => addWidget(w.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-background border border-border hover:border-primary/50 hover:bg-primary/5 transition-all text-xs font-medium"
                >
                  <Icon className="w-3.5 h-3.5 text-primary" />
                  {w.title}
                  <Plus className="w-3 h-3 text-muted-foreground" />
                </button>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Widgets grid — reorderable in edit mode */}
      {editMode ? (
        <Reorder.Group
          axis="y"
          values={layout}
          onReorder={handleReorder}
          className="space-y-3"
        >
          {layout.map(id => {
            const def = WIDGET_CATALOG.find(w => w.id === id);
            if (!def) return null;
            const Icon = def.icon;
            return (
              <Reorder.Item key={id} value={id} className="cursor-grab active:cursor-grabbing">
                <Card className="border border-primary/20 bg-card/80 ">
                  <CardHeader className="pb-2 pt-3 px-4">
                    <div className="flex items-center gap-2">
                      <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <Icon className="w-4 h-4 text-primary flex-shrink-0" />
                      <CardTitle className="text-sm flex-1">{def.title}</CardTitle>
                      <button
                        onClick={() => removeWidget(id)}
                        className="p-1 rounded-lg hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <WidgetContent id={id} />
                  </CardContent>
                </Card>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {layout.map(id => {
            const def = WIDGET_CATALOG.find(w => w.id === id);
            if (!def) return null;
            const Icon = def.icon;
            const isFullWidth = def.size === 'lg';
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={isFullWidth ? 'md:col-span-2' : ''}
              >
                <Card className="border border-border  bg-card/50 h-full">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Icon className="w-4 h-4 text-primary" />
                      {def.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <WidgetContent id={id} />
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}



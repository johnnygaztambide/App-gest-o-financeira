import { lazy, Suspense } from 'react';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { useFinance } from '@/contexts/FinanceContext';
import { MonthSelector } from '@/shared/components/MonthSelector';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line, Legend, AreaChart, Area, ReferenceLine } from 'recharts';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Download, TrendingUp, TrendingDown, DollarSign, AlertTriangle, FileText } from 'lucide-react';
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { EmptyState } from '@/shared/components/EmptyState';
import { BarChart3, PieChart as PieChartIcon, History, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatCurrency } from '@/lib/format';

const MonthlyDigestContent = lazy(() => import('@/pages/MonthlyDigestPage'));

const COLORS = ['#7C3AED', '#3b82f6', '#f97316', '#ef4444', '#10b981', '#ec4899', '#06b6d4', '#f59e0b', '#6366f1', '#94a3b8'];

const StatsPage = () => {
  const { currentMonth } = useFinance();
  const { transactions, allTransactions, isLoading } = useTransactions(currentMonth);
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { cards } = useCards();
  const { budgets } = useBudgets();
  const navigateStats = useNavigate();
  const [statsSearchParams, setStatsSearchParams] = useSearchParams();
  const statsSubTab = statsSearchParams.get('tab') === 'digest' ? 'digest' : 'analysis';

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [periodFilter, setPeriodFilter] = useState<'month' | 'quarter' | 'semester' | 'year'>('month');

  // Clickable legend toggles
  const [showIncomeLine, setShowIncomeLine] = useState(true);
  const [showExpenseLine, setShowExpenseLine] = useState(true);
  const [showIncomeBar, setShowIncomeBar] = useState(true);
  const [showExpenseBar, setShowExpenseBar] = useState(true);

  // Calculate period-filtered transactions (excluding exclude_from_reports)
  const periodTransactions = (() => {
    let txs;
    if (periodFilter === 'month') {
      txs = transactions;
    } else {
      const monthsBack = periodFilter === 'quarter' ? 3 : periodFilter === 'semester' ? 6 : 12;
      const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - monthsBack + 1, 1);
      const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
      txs = allTransactions.filter((t: any) => {
        const td = new Date(t.date);
        return td >= startDate && td <= endDate;
      });
    }
    return txs.filter((t: any) => !t.exclude_from_reports);
  })();

  const income = periodTransactions.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const expense = periodTransactions.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const balance = income - expense;

  // Category breakdown for pie chart
  const expenseTxs = periodTransactions.filter((t: any) => t.type === 'expense');
  const categoryMap: Record<string, { name: string; value: number; icon: string; id: string }> = {};
  expenseTxs.forEach((tx: any) => {
    const catName = tx.category?.name || 'Sem categoria';
    const catIcon = tx.category?.icon || '📦';
    const catId = tx.category_id || 'none';
    if (!categoryMap[catName]) categoryMap[catName] = { name: catName, value: 0, icon: catIcon, id: catId };
    categoryMap[catName].value += Number(tx.amount);
  });
  const pieData = Object.values(categoryMap).sort((a, b) => b.value - a.value);

  // Monthly evolution (last 12 months)
  const monthlyData: { month: string; income: number; expense: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
    const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    const monthTxs = allTransactions.filter((t: any) => {
      const td = new Date(t.date);
      return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
    });
    const inc = monthTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
    const exp = monthTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
    monthlyData.push({ month: monthLabel, income: inc, expense: exp });
  }

  // Net Worth
  const totalAccountBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);
  const totalCardDebt = cards.reduce((s, c) => s + Number(c.used_limit), 0);
  const netWorth = totalAccountBalance - totalCardDebt;

  // Cash Flow Projection (improved: recurring, cards, horizon toggle)
  const [projectionHorizon, setProjectionHorizon] = useState<30 | 60 | 90>(90);
  const projectionMonths = Math.ceil(projectionHorizon / 30);

  // Recurring transactions for projection
  const recurringTxs = allTransactions.filter((t: any) => t.is_recurring);
  const recurringIncome = recurringTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const recurringExpense = recurringTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);

  // Fallback to average for non-recurring
  const last3Income: number[] = [];
  const last3Expense: number[] = [];
  for (let i = 1; i <= 3; i++) {
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
    const mTxs = allTransactions.filter((t: any) => {
      const td = new Date(t.date);
      return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
    });
    last3Income.push(mTxs.filter((t: any) => t.type === 'income' && !t.is_recurring).reduce((s: number, t: any) => s + Number(t.amount), 0));
    last3Expense.push(mTxs.filter((t: any) => t.type === 'expense' && !t.is_recurring).reduce((s: number, t: any) => s + Number(t.amount), 0));
  }
  const avgNonRecIncome = last3Income.length > 0 ? last3Income.reduce((a, b) => a + b, 0) / last3Income.length : 0;
  const avgNonRecExpense = last3Expense.length > 0 ? last3Expense.reduce((a, b) => a + b, 0) / last3Expense.length : 0;

  const projectionData: { month: string; income: number; expense: number; balance: number }[] = [];
  let runningBalance = totalAccountBalance;
  for (let i = 1; i <= projectionMonths; i++) {
    const futureDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + i, 1);
    const monthLabel = futureDate.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    const installmentExpense = allTransactions.filter((t: any) => {
      if (!t.installment_group_id || !t.total_installments || !t.current_installment) return false;
      const remaining = t.total_installments - t.current_installment;
      return remaining >= i && t.type === 'expense';
    }).reduce((s: number, t: any) => s + Number(t.amount), 0);

    // Card debt projected
    const cardDebtProjected = cards.reduce((s, c) => s + Number(c.used_limit), 0);

    const projIncome = recurringIncome + avgNonRecIncome;
    const projExpense = recurringExpense + avgNonRecExpense + installmentExpense + (i === 1 ? cardDebtProjected : 0);
    runningBalance += projIncome - projExpense;

    projectionData.push({
      month: monthLabel,
      income: Math.round(projIncome),
      expense: Math.round(projExpense),
      balance: Math.round(runningBalance),
    });
  }

  const hasNegativeProjection = projectionData.some(p => p.balance < 0);

  // Drill-down filtered transactions
  const drillDownTxs = selectedCategory
    ? expenseTxs.filter((t: any) => (t.category_id || 'none') === selectedCategory)
    : [];

  // Export CSV (improved: BOM, more fields, period-aware)
  const exportCSV = () => {
    const headers = ['Data', 'Descrição', 'Tipo', 'Valor', 'Categoria', 'Conta/Cartão', 'Status', 'Tags', 'Notas', 'Parcela'];
    const getAccountOrCard = (t: any) => {
      if (t.account_id) {
        const acc = accounts.find((a: any) => a.id === t.account_id);
        return acc?.name || '';
      }
      if (t.card_id) {
        const card = cards.find((c: any) => c.id === t.card_id);
        return card ? `${card.name} ••${card.last_digits || '00'}` : '';
      }
      return '';
    };
    const rows = periodTransactions.map((t: any) => [
      new Date(t.date).toLocaleDateString('pt-BR'),
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.type === 'income' ? 'Receita' : t.type === 'expense' ? 'Despesa' : 'Transferência',
      Number(t.amount).toFixed(2).replace('.', ','),
      t.category?.name || 'Sem categoria',
      getAccountOrCard(t),
      t.paid ? 'Pago' : 'Pendente',
      (t.tags || []).join(', '),
      `"${(t.notes || '').replace(/"/g, '""')}"`,
      t.total_installments ? `${t.current_installment}/${t.total_installments}` : '',
    ]);
    const csv = '\uFEFF' + [headers, ...rows].map(r => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const periodLabel = periodFilter === 'month' ? currentMonth.toISOString().slice(0, 7) : periodFilter;
    a.href = url;
    a.download = `transacoes_${periodLabel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  const renderClickableLegend = (
    showA: boolean, toggleA: () => void, labelA: string, colorA: string,
    showB: boolean, toggleB: () => void, labelB: string, colorB: string,
  ) => (
    <div className="flex items-center justify-center gap-4 mt-2">
      <button onClick={toggleA} className={`flex items-center gap-1.5 text-xs font-medium transition-opacity ${showA ? 'opacity-100' : 'opacity-40'}`}>
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colorA }} />
        {labelA}
      </button>
      <button onClick={toggleB} className={`flex items-center gap-1.5 text-xs font-medium transition-opacity ${showB ? 'opacity-100' : 'opacity-40'}`}>
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colorB }} />
        {labelB}
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-1">
        <h1 className="font-display text-2xl font-bold">Estatísticas</h1>
        <div className="flex items-center gap-2">
          <Button onClick={async () => {
            const session = (await supabase.auth.getSession()).data.session;
            if (!session) return;
            const month = currentMonth.getMonth() + 1;
            const year = currentMonth.getFullYear();
            const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
            // Token enviado via header Authorization, não na URL
            const url = `https://${projectId}.supabase.co/functions/v1/generate-report?month=${month}&year=${year}`;
            const win = window.open('about:blank', '_blank');
            if (win) {
              fetch(url, { headers: { Authorization: `Bearer ${session.access_token}` } })
                .then(r => r.blob())
                .then(blob => {
                  const blobUrl = URL.createObjectURL(blob);
                  win.location.href = blobUrl;
                })
                .catch(() => { win.close(); });
            }
          }} variant="outline" size="sm" className="rounded-xl gap-2">
            <FileText className="w-4 h-4" /> Relatório PDF
          </Button>
          <Button onClick={exportCSV} variant="outline" size="sm" className="rounded-xl gap-2">
            <Download className="w-4 h-4" /> Exportar CSV
          </Button>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mb-4">Análise detalhada das suas finanças</p>

      {/* Sub-navigation tabs */}
      <div className="flex gap-1 bg-secondary/50 rounded-xl p-1 w-fit mb-4">
        <button
          onClick={() => setStatsSearchParams({})}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            statsSubTab === 'analysis' ? 'font-semibold bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Análise
        </button>
        <button
          onClick={() => setStatsSearchParams({ tab: 'digest' })}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
            statsSubTab === 'digest' ? 'font-semibold bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Relatório Mensal
        </button>
      </div>

      {statsSubTab === 'digest' && (
        <Suspense fallback={<div className="space-y-4"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-40 rounded-2xl" /></div>}>
          <MonthlyDigestContent />
        </Suspense>
      )}

      {statsSubTab === 'analysis' && (<>

      <div className="glass-card rounded-2xl border p-3 mb-4">
        <MonthSelector />
      </div>

      {/* Period filter pills */}
      <div className="flex gap-2 mb-6">
        {([
          { key: 'month' as const, label: 'Mês' },
          { key: 'quarter' as const, label: 'Trimestre' },
          { key: 'semester' as const, label: 'Semestre' },
          { key: 'year' as const, label: 'Ano' },
        ]).map(p => (
          <button
            key={p.key}
            onClick={() => setPeriodFilter(p.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${periodFilter === p.key
                ? 'bg-primary/10 border-primary/30 text-primary'
                : 'border-border text-muted-foreground hover:text-foreground'
              }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Saldo Total', value: netWorth, icon: DollarSign, color: netWorth >= 0 ? 'text-income' : 'text-expense' },
          { label: 'Receitas', value: income, icon: TrendingUp, color: 'text-income' },
          { label: 'Despesas', value: expense, icon: TrendingDown, color: 'text-expense' },
          { label: 'Balanço', value: balance, icon: DollarSign, color: balance >= 0 ? 'text-income' : 'text-expense' },
        ].map((item, i) => (
          <motion.div key={item.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="glass-card rounded-2xl border p-4 premium-shadow">
            <div className="flex items-center gap-1.5 mb-1">
              <item.icon className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{item.label}</span>
            </div>
            <p className={`font-bold text-lg ${item.color}`}>{formatCurrency(item.value)}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Monthly evolution chart with clickable legend */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-2xl border p-5 premium-shadow">
          <h3 className="font-semibold text-sm mb-4">Evolução Mensal (12 meses)</h3>
          <div className="h-64">
            {monthlyData.every(d => d.income === 0 && d.expense === 0) ? (
              <EmptyState
                icon={History}
                title="Sem histórico"
                description="Os dados de evolução aparecerão conforme você registra suas transações."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                  {showIncomeLine && <Line type="monotone" dataKey="income" name="Receitas" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />}
                  {showExpenseLine && <Line type="monotone" dataKey="expense" name="Despesas" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />}
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
          {renderClickableLegend(
            showIncomeLine, () => setShowIncomeLine(v => !v), 'Receitas', '#10b981',
            showExpenseLine, () => setShowExpenseLine(v => !v), 'Despesas', '#ef4444',
          )}
        </motion.div>

        {/* Pie chart with drill-down */}
        {pieData.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card rounded-2xl border p-5 premium-shadow">
            <h3 className="font-semibold text-sm mb-4">Despesas por Categoria</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value"
                    onClick={(_, idx) => {
                      const item = pieData[idx];
                      setSelectedCategory(selectedCategory === item.id ? null : item.id);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {pieData.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} opacity={selectedCategory && pieData[idx]?.id !== selectedCategory ? 0.3 : 1} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-3">
              {pieData.map((item, i) => {
                const total = pieData.reduce((s, p) => s + p.value, 0);
                const pct = ((item.value / total) * 100).toFixed(0);
                return (
                  <button
                    key={item.name}
                    onClick={() => setSelectedCategory(selectedCategory === item.id ? null : item.id)}
                    className={`flex items-center justify-between w-full p-1.5 rounded-lg transition-colors ${selectedCategory === item.id ? 'bg-primary/10' : 'hover:bg-secondary'}`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-sm">{item.icon} {item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{formatCurrency(item.value)}</span>
                      <span className="text-xs text-muted-foreground">{pct}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Drill-down transactions */}
      {selectedCategory && drillDownTxs.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-xl border p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">Transações: {drillDownTxs[0]?.category?.name || 'Sem categoria'}</h3>
            <button onClick={() => setSelectedCategory(null)} className="text-xs text-primary hover:underline">Limpar</button>
          </div>
          <div className="space-y-2">
            {drillDownTxs.map((tx: any) => (
              <div key={tx.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString('pt-BR')}</p>
                </div>
                <span className="text-sm font-semibold text-expense">{formatCurrency(Number(tx.amount))}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Cash Flow Projection */}
      {allTransactions.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="bg-card rounded-xl border p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h3 className="font-semibold text-sm">Projeção de Fluxo de Caixa</h3>
              <div className="flex gap-1">
                {([30, 60, 90] as const).map(h => (
                  <button
                    key={h}
                    onClick={() => setProjectionHorizon(h)}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${projectionHorizon === h ? 'bg-primary/10 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {h}d
                  </button>
                ))}
              </div>
            </div>
            {hasNegativeProjection && (
              <span className="flex items-center gap-1 text-xs text-expense font-medium">
                <AlertTriangle className="w-3.5 h-3.5" /> Saldo negativo projetado
              </span>
            )}
          </div>
          <div className="h-56 mb-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectionData}>
                <defs>
                  <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="negativeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                <Area type="monotone" dataKey="balance" name="Saldo Proj." stroke="#7C3AED" strokeWidth={2} fill="url(#balanceGradient)" dot={{ r: 4 }} />
                <Line type="monotone" dataKey="income" name="Receitas Proj." stroke="#10b981" strokeWidth={1.5} strokeDasharray="5 5" dot={{ r: 2 }} />
                <Line type="monotone" dataKey="expense" name="Despesas Proj." stroke="#ef4444" strokeWidth={1.5} strokeDasharray="5 5" dot={{ r: 2 }} />
                {hasNegativeProjection && <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Zona de risco', fontSize: 9, fill: '#ef4444' }} />}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 text-xs text-muted-foreground font-medium">Mês</th>
                  <th className="text-right py-2 text-xs text-muted-foreground font-medium">Receitas</th>
                  <th className="text-right py-2 text-xs text-muted-foreground font-medium">Despesas</th>
                  <th className="text-right py-2 text-xs text-muted-foreground font-medium">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {projectionData.map(row => (
                  <tr key={row.month} className="border-b last:border-0">
                    <td className="py-2 font-medium">{row.month}</td>
                    <td className="py-2 text-right text-income">{formatCurrency(row.income)}</td>
                    <td className="py-2 text-right text-expense">{formatCurrency(row.expense)}</td>
                    <td className={`py-2 text-right font-semibold ${row.balance >= 0 ? 'text-income' : 'text-expense'}`}>
                      {formatCurrency(row.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Daily spending bar chart with clickable legend */}
      {transactions.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="bg-card rounded-xl border p-5">
          <h3 className="font-semibold text-sm mb-4">Fluxo Diário</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={(() => {
                const dailyMap: Record<number, { income: number; expense: number }> = {};
                periodTransactions.forEach((tx: any) => {
                  const day = new Date(tx.date).getDate();
                  if (!dailyMap[day]) dailyMap[day] = { income: 0, expense: 0 };
                  if (tx.type === 'income') dailyMap[day].income += Number(tx.amount);
                  else if (tx.type === 'expense') dailyMap[day].expense += Number(tx.amount);
                });
                return Object.entries(dailyMap).map(([day, vals]) => ({ day: `${day}`, ...vals })).sort((a, b) => parseInt(a.day) - parseInt(b.day));
              })()}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                {showIncomeBar && <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} />}
                {showExpenseBar && <Bar dataKey="expense" fill="#ef4444" radius={[4, 4, 0, 0]} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
          {renderClickableLegend(
            showIncomeBar, () => setShowIncomeBar(v => !v), 'Receitas', '#10b981',
            showExpenseBar, () => setShowExpenseBar(v => !v), 'Despesas', '#ef4444',
          )}
        </motion.div>
      )}

      {/* Quarterly Comparison */}
      {allTransactions.length > 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="bg-card rounded-xl border p-5 mt-6">
          <h3 className="font-semibold text-sm mb-4">Comparativo Trimestral</h3>
          {(() => {
            const now = currentMonth;
            const curQ = Math.floor(now.getMonth() / 3);
            const curYear = now.getFullYear();
            const prevQ = curQ === 0 ? 3 : curQ - 1;
            const prevYear = curQ === 0 ? curYear - 1 : curYear;

            const getQuarterTxs = (q: number, y: number) => {
              const startMonth = q * 3;
              const start = new Date(y, startMonth, 1);
              const end = new Date(y, startMonth + 3, 0);
              return allTransactions.filter((t: any) => {
                const d = new Date(t.date);
                return d >= start && d <= end && t.type === 'expense' && !t.exclude_from_reports;
              });
            };

            const curQTxs = getQuarterTxs(curQ, curYear);
            const prevQTxs = getQuarterTxs(prevQ, prevYear);

            const curByCat: Record<string, number> = {};
            const prevByCat: Record<string, number> = {};
            curQTxs.forEach((t: any) => { const k = t.category_id || 'none'; curByCat[k] = (curByCat[k] || 0) + Number(t.amount); });
            prevQTxs.forEach((t: any) => { const k = t.category_id || 'none'; prevByCat[k] = (prevByCat[k] || 0) + Number(t.amount); });

            const allCats = new Set([...Object.keys(curByCat), ...Object.keys(prevByCat)]);
            const comparison = Array.from(allCats).map(catId => {
              const cat = categories.find(c => c.id === catId);
              const cur = curByCat[catId] || 0;
              const prev = prevByCat[catId] || 0;
              const change = prev > 0 ? ((cur - prev) / prev) * 100 : (cur > 0 ? 100 : 0);
              return { catId, name: cat?.name || 'Outros', icon: cat?.icon || '📦', cur, prev, change };
            }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));

            const top5 = comparison.slice(0, 5);
            const qLabels = ['Q1', 'Q2', 'Q3', 'Q4'];
            const curTotal = Object.values(curByCat).reduce((s, v) => s + v, 0);
            const prevTotal = Object.values(prevByCat).reduce((s, v) => s + v, 0);
            const totalChange = prevTotal > 0 ? ((curTotal - prevTotal) / prevTotal) * 100 : 0;

            return (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs text-muted-foreground">{qLabels[prevQ]} {prevYear}</span>
                  <span className="text-xs">→</span>
                  <span className="text-xs font-medium">{qLabels[curQ]} {curYear}</span>
                  <span className={`text-xs font-semibold ml-auto ${totalChange > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                    {totalChange > 0 ? '+' : ''}{totalChange.toFixed(1)}% total
                  </span>
                </div>
                {top5.length > 0 && (
                  <div className="h-48 mb-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={top5}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                        <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                        <Bar dataKey="prev" name={`${qLabels[prevQ]} ${prevYear}`} fill="hsl(var(--border))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="cur" name={`${qLabels[curQ]} ${curYear}`} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
                <div className="space-y-1">
                  {top5.map(c => (
                    <div key={c.catId} className="flex items-center justify-between text-xs py-1.5">
                      <span>{c.icon} {c.name}</span>
                      <span className={`font-semibold ${c.change > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                        {c.change > 0 ? '+' : ''}{c.change.toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
                {top5.length > 0 && top5[0].change > 20 && (
                  <p className="text-xs text-muted-foreground mt-3 bg-secondary/50 rounded-lg p-2">
                    📊 Você gastou {top5[0].change.toFixed(0)}% a mais em <strong>{top5[0].name}</strong> neste trimestre.
                  </p>
                )}
              </div>
            );
          })()}
        </motion.div>
      )}

      {/* Net Worth Evolution (last 12 months) */}
      {allTransactions.length > 0 && (() => {
        const totalAccBal = accounts.reduce((s, a) => s + Number(a.balance), 0);
        const totalDebt = cards.reduce((s, c) => s + Number(c.used_limit), 0);
        const currentNetWorth = totalAccBal - totalDebt;

        const nwData: { month: string; value: number }[] = [];
        let runNW = currentNetWorth;
        const months: { month: string; net: number }[] = [];

        for (let i = 0; i <= 11; i++) {
          const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
          const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
          const mTxs = allTransactions.filter((t: any) => {
            const td = new Date(t.date);
            return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
          });
          const inc = mTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
          const exp = mTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
          months.push({ month: monthLabel, net: inc - exp });
        }

        // Build backwards: current is known, subtract net to get previous
        for (let i = 0; i < months.length; i++) {
          nwData.unshift({ month: months[i].month, value: Math.round(runNW) });
          if (i < months.length - 1) runNW -= months[i].net;
        }

        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="bg-card rounded-xl border p-5 mt-6">
            <h3 className="font-semibold text-sm mb-4">Evolução Patrimonial (12 meses)</h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={nwData}>
                  <defs>
                    <linearGradient id="nwGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                  <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="value" name="Patrimônio" stroke="#10b981" strokeWidth={2} fill="url(#nwGradient)" dot={{ r: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        );
      })()}

      {/* Tag Cloud */}
      {(() => {
        const tagFreq: Record<string, number> = {};
        periodTransactions.forEach((t: any) => {
          (t.tags || []).forEach((tag: string) => {
            tagFreq[tag] = (tagFreq[tag] || 0) + 1;
          });
        });
        const tags = Object.entries(tagFreq).sort((a, b) => b[1] - a[1]);
        if (tags.length === 0) return null;
        const maxFreq = Math.max(...tags.map(t => t[1]));
        const tagColors = ['#7C3AED', '#3b82f6', '#f97316', '#ef4444', '#10b981', '#ec4899', '#06b6d4', '#f59e0b'];

        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="bg-card rounded-xl border p-5 mt-6">
            <h3 className="font-semibold text-sm mb-4">Nuvem de Tags</h3>
            <div className="flex flex-wrap gap-2">
              {tags.map(([tag, freq], i) => {
                const size = 12 + (freq / maxFreq) * 16;
                return (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg cursor-pointer hover:opacity-80 transition-opacity"
                    style={{ fontSize: `${size}px`, color: tagColors[i % tagColors.length], backgroundColor: `${tagColors[i % tagColors.length]}15` }}
                  >
                    {tag} <span className="text-[10px] opacity-60">({freq})</span>
                  </span>
                );
              })}
            </div>
          </motion.div>
        );
      })()}

      {/* Top 10 Merchants */}
      {(() => {
        const merchantMap: Record<string, number> = {};
        periodTransactions.filter((t: any) => t.merchant && t.type === 'expense').forEach((t: any) => {
          merchantMap[t.merchant] = (merchantMap[t.merchant] || 0) + Number(t.amount);
        });
        const top10 = Object.entries(merchantMap).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, value]) => ({ name, value }));
        if (top10.length === 0) return null;

        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="bg-card rounded-xl border p-5 mt-6">
            <h3 className="font-semibold text-sm mb-4">Top 10 Comerciantes</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={top10} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" width={100} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))' }} />
                  <Bar dataKey="value" name="Total" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        );
      })()}

      {/* SPENDING PATTERNS — Heatmap por dia da semana */}
      {allTransactions.length > 0 && (() => {
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        const dayTotals: number[] = [0, 0, 0, 0, 0, 0, 0];
        const dayCounts: number[] = [0, 0, 0, 0, 0, 0, 0];
        const dayCats: Record<number, Record<string, number>> = { 0: {}, 1: {}, 2: {}, 3: {}, 4: {}, 5: {}, 6: {} };

        allTransactions.filter((t: any) => t.type === 'expense' && !t.exclude_from_reports).forEach((t: any) => {
          const dow = new Date(t.date + 'T00:00:00').getDay();
          dayTotals[dow] += Number(t.amount);
          dayCounts[dow]++;
          const catName = t.category?.name || 'Outros';
          dayCats[dow][catName] = (dayCats[dow][catName] || 0) + Number(t.amount);
        });

        const avgByDay = dayTotals.map((total, i) => ({
          day: days[i],
          avg: dayCounts[i] > 0 ? total / dayCounts[i] : 0,
          total,
          topCat: Object.entries(dayCats[i]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—',
        }));

        const maxAvg = Math.max(...avgByDay.map(d => d.avg));
        const maxDayIdx = avgByDay.findIndex(d => d.avg === maxAvg);
        const minDayIdx = avgByDay.reduce((mi, d, i) => d.avg < avgByDay[mi].avg ? i : mi, 0);
        const ratio = maxAvg > 0 && avgByDay[minDayIdx].avg > 0
          ? (maxAvg / avgByDay[minDayIdx].avg).toFixed(1)
          : null;

        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="bg-card rounded-xl border p-5 mt-6">
            <h3 className="font-semibold text-sm mb-1">Padrões de Gastos por Dia da Semana</h3>
            {ratio && maxAvg > 0 && (
              <p className="text-xs text-muted-foreground mb-4">
                💡 Você gasta <strong>{ratio}x mais</strong> às <strong>{days[maxDayIdx]}</strong> do que às <strong>{days[minDayIdx]}</strong>
              </p>
            )}
            <div className="grid grid-cols-7 gap-1.5 mb-4">
              {avgByDay.map((d, i) => {
                const intensity = maxAvg > 0 ? d.avg / maxAvg : 0;
                const opacity = 0.1 + intensity * 0.85;
                return (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <div
                      className="w-full rounded-lg flex items-center justify-center text-[10px] font-semibold text-white"
                      style={{ height: '52px', background: `hsl(var(--primary) / ${opacity})`, color: intensity > 0.5 ? 'white' : 'hsl(var(--foreground))' }}
                    >
                      {d.avg > 0 ? formatCurrency(d.avg).replace('R$', '').trim().split(',')[0] : '—'}
                    </div>
                    <span className="text-[10px] text-muted-foreground font-medium">{d.day}</span>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {avgByDay.map((d, i) => (
                <div key={i} className="text-center">
                  <p className="text-[9px] text-muted-foreground leading-tight truncate" title={d.topCat}>{d.topCat}</p>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={avgByDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Bar dataKey="avg" name="Média de gastos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.div>
        );
      })()}

      {/* SPENDING SCORE — Score por categoria */}
      {allTransactions.length > 0 && (() => {
        const now = new Date(currentMonth);
        // Last 3 months budgets & transactions
        const scoreData: { name: string; icon: string; score: number; trend: string; overBudgetCount: number; avgOverPct: number }[] = [];

        categories.filter(c => c.type === 'expense').forEach(cat => {
          let overCount = 0;
          let totalPct = 0;
          let monthsWithBudget = 0;

          for (let m = 0; m < 3; m++) {
            const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
            const budget = budgets?.find((b: any) => b.category_id === cat.id && b.month === d.getMonth() + 1 && b.year === d.getFullYear());
            if (!budget || !Number(budget.planned_amount)) continue;
            monthsWithBudget++;

            const spent = allTransactions.filter((t: any) => {
              const td = new Date(t.date);
              return t.category_id === cat.id && t.type === 'expense' && !t.exclude_from_reports &&
                td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear();
            }).reduce((s: number, t: any) => s + Number(t.amount), 0);

            const pct = (spent / Number(budget.planned_amount)) * 100;
            totalPct += pct;
            if (pct > 100) overCount++;
          }

          if (monthsWithBudget === 0) return;
          const avgPct = totalPct / monthsWithBudget;
          const score = Math.max(0, Math.min(100, Math.round(100 - (avgPct - 100))));
          const trend = overCount === 0 ? '✅' : overCount === 1 ? '⚠️' : '🚨';
          scoreData.push({ name: cat.name, icon: cat.icon, score, trend, overBudgetCount: overCount, avgOverPct: avgPct });
        });

        scoreData.sort((a, b) => a.score - b.score);
        if (scoreData.length === 0) return null;

        return (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="bg-card rounded-xl border p-5 mt-6">
            <h3 className="font-semibold text-sm mb-1">Score de Gastos por Categoria</h3>
            <p className="text-xs text-muted-foreground mb-4">Baseado nos últimos 3 meses vs orçamento. 100 = dentro do orçamento sempre.</p>
            <div className="space-y-3">
              {scoreData.map((item, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">{item.trend} <span>{item.icon}</span> {item.name}</span>
                    <span className={`font-bold text-sm ${item.score >= 80 ? 'text-emerald-500' : item.score >= 50 ? 'text-amber-500' : 'text-destructive'}`}>{item.score}/100</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${item.score}%`,
                        background: item.score >= 80 ? '#10b981' : item.score >= 50 ? '#f59e0b' : '#ef4444'
                      }}
                    />
                  </div>
                  {item.overBudgetCount > 0 && (
                    <p className="text-[10px] text-muted-foreground">Estourou em {item.overBudgetCount}/3 meses · Média {item.avgOverPct.toFixed(0)}% do orçamento</p>
                  )}
                </div>
              ))}
            </div>
            {scoreData[0]?.score < 50 && (
              <div className="mt-4 p-3 rounded-lg bg-destructive/10 text-xs text-destructive">
                🚨 Top categoria crítica: <strong>{scoreData[0].icon} {scoreData[0].name}</strong> — gasta consistentemente acima do orçamento.
              </div>
            )}
          </motion.div>
        );
      })()}

      {transactions.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-sm">Nenhum dado para exibir neste mês</p>
        </div>
      )}
      </>)}
    </div>
  );
};

export default StatsPage;

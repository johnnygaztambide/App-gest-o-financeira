import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useProfile } from '@/shared/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { useCategories } from '@/shared/hooks/useCategories';
import { useDashboardSummary, useMoneyFlow } from './hooks/useDashboard';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import { ArrowUpRight, Plus, TrendingUp, TrendingDown, ChevronRight, Wallet, CreditCard, Target, ArrowRight } from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, PieChart, Pie, Cell, ResponsiveContainer,
} from 'recharts';
import { AddTransactionSheet } from '@/features/transactions/components/AddTransactionSheet';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/format';

const card = 'bg-card rounded-2xl shadow-[0_2px_16px_rgba(0,0,0,0.06)] hover:shadow-[0_4px_24px_rgba(0,0,0,0.10)] transition-shadow duration-300';

const formatSplit = (value: number) => {
  const abs = Math.abs(value);
  const int = new Intl.NumberFormat('pt-BR').format(Math.floor(abs));
  const dec = abs.toFixed(2).split('.')[1];
  const prefix = value < 0 ? '-R$\u00a0' : 'R$\u00a0';
  return { int: `${prefix}${int}`, dec: `,${dec}` };
};

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.35, ease: 'easeOut' },
});

const Dashboard = () => {
  const { currentMonth } = useFinance();
  const { user } = useAuth();
  const { accounts, isLoading: accLoading } = useAccounts();
  const { transactions, isLoading: txLoading } = useTransactions(currentMonth);
  const { goals } = useGoals();
  const { profile } = useProfile();
  const [showAdd, setShowAdd] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showValues = !(profile?.hide_values);

  useEffect(() => {
    if (!user?.id) return;
    const month = currentMonth.getMonth() + 1;
    const year = currentMonth.getFullYear();
    const prefetch = (key: string[], fn: () => Promise<any>) =>
      queryClient.prefetchQuery({ queryKey: key, queryFn: fn, staleTime: 60_000 });
    prefetch(['budgets', user.id, month, year], async () => {
      const { data, error } = await supabase.from('budgets').select('*, categories(name, icon, color)').eq('user_id', user.id).eq('month', month).eq('year', year);
      if (error) throw error; return data;
    });
    prefetch(['credit_cards', user.id], async () => {
      const { data, error } = await supabase.from('credit_cards').select('*').eq('user_id', user.id).order('sort_order');
      if (error) throw error; return data;
    });
  }, [user?.id, currentMonth.getMonth(), currentMonth.getFullYear()]);

  const { data: summary, comparison } = useDashboardSummary(currentMonth);
  const { data: flowData } = useMoneyFlow(currentMonth);

  const totalBalance = summary?.total_balance ?? 0;
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const totalSavings = summary?.total_savings ?? goals.reduce((s, g) => s + g.current_amount, 0);
  const balanceChange = comparison?.balance_change_pct ?? null;
  const incomeChange = comparison?.income_change_pct ?? null;
  const expenseChange = comparison?.expense_change_pct ?? null;
  const savingsChange = comparison?.savings_change_pct ?? null;

  const barData = useMemo(() => flowData && flowData.length > 0 ? flowData : [], [flowData]);

  const budgetData = useMemo(() => {
    const colors = [
      'hsl(152 55% 38%)', 'hsl(152 45% 52%)', 'hsl(152 35% 65%)',
      'hsl(210 70% 55%)', 'hsl(38 92% 55%)', 'hsl(0 65% 58%)',
    ];
    const map: Record<string, number> = {};
    transactions.filter((t: any) => t.type === 'expense' && !t.exclude_from_reports)
      .forEach((tx: any) => { const n = tx.category?.name || 'Outros'; map[n] = (map[n] || 0) + Number(tx.amount); });
    return Object.entries(map).sort(([, a], [, b]) => b - a).slice(0, 6)
      .map(([name, value], i) => ({ name, value, color: colors[i % colors.length] }));
  }, [transactions]);

  const pieTotal = budgetData.reduce((s, d) => s + d.value, 0);
  const isLoading = accLoading || txLoading;
  const firstName = profile?.full_name?.split(' ')[0] ?? 'Olá';
  const monthLabel = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  if (isLoading) return (
    <div className="space-y-5 p-6">
      <Skeleton className="h-44 rounded-2xl" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">

      {/* ── Row 1: Hero + Quick Access ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Hero card */}
        <motion.div {...fadeUp(0)} className={cn(card, 'lg:col-span-2 p-7 relative overflow-hidden')}>
          {/* Blob decorativo */}
          <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-primary/8 blur-3xl pointer-events-none" />
          <div className="absolute right-16 -bottom-8 w-36 h-36 rounded-full bg-primary/5 blur-2xl pointer-events-none" />

          <div className="relative">
            <p className="text-sm text-muted-foreground font-medium mb-1 capitalize">{monthLabel}</p>
            <h1 className="text-2xl font-bold text-foreground mb-1">
              Olá, <span className="text-primary">{firstName}!</span> 👋
            </h1>
            <p className="text-sm text-muted-foreground mb-6">Aqui está o seu panorama financeiro de hoje.</p>

            <div className="mb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1">Saldo total</p>
              {showValues ? (
                <div className="flex items-end gap-1">
                  <span className="text-5xl font-bold tracking-tight text-foreground leading-none">
                    {formatSplit(totalBalance).int}
                  </span>
                  <span className="text-2xl font-semibold text-muted-foreground/50 mb-0.5">
                    {formatSplit(totalBalance).dec}
                  </span>
                </div>
              ) : (
                <span className="text-5xl font-bold text-foreground">••••••</span>
              )}
              {balanceChange !== null && (
                <div className="flex items-center gap-2 mt-2">
                  <span className={cn('text-xs font-medium px-2.5 py-1 rounded-full inline-flex items-center gap-1',
                    balanceChange >= 0 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500')}>
                    {balanceChange >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(balanceChange).toFixed(1)}%
                  </span>
                  <span className="text-xs text-muted-foreground">vs mês anterior</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-semibold shadow-sm hover:shadow-md hover:brightness-105 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              Nova Transação
            </button>
          </div>
        </motion.div>

        {/* Quick access column */}
        <div className="flex flex-col gap-5">
          {[
            { icon: Wallet, label: 'Contas', sub: `${accounts.length} conta${accounts.length !== 1 ? 's' : ''}`, url: '/accounts', delay: 0.05 },
            { icon: Target, label: 'Metas', sub: `${goals.filter(g => g.current_amount >= g.target_amount && g.target_amount > 0).length} de ${goals.length} concluídas`, url: '/goals', delay: 0.1 },
            { icon: CreditCard, label: 'Cartões', sub: `${accounts.filter((a: any) => a.type === 'credit').length} ativo${accounts.filter((a: any) => a.type === 'credit').length !== 1 ? 's' : ''}`, url: '/cards', delay: 0.15 },
          ].map(({ icon: Icon, label, sub, url, delay }) => (
            <motion.button
              key={url}
              {...fadeUp(delay)}
              onClick={() => navigate(url)}
              className={cn(card, 'flex-1 p-5 flex items-center gap-4 text-left group cursor-pointer w-full')}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/15 transition-colors">
                <Icon className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-foreground">{label}</p>
                <p className="text-xs text-muted-foreground truncate">{sub}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
            </motion.button>
          ))}
        </div>
      </div>

      {/* ── Row 2: 4 mini stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { title: 'Saldo Total', value: totalBalance, change: balanceChange, pos: balanceChange !== null ? balanceChange >= 0 : null, delay: 0 },
          { title: 'Receitas', value: income, change: incomeChange, pos: incomeChange !== null ? incomeChange >= 0 : null, delay: 0.05 },
          { title: 'Despesas', value: expense, change: expenseChange, pos: expenseChange !== null ? expenseChange <= 0 : null, delay: 0.1 },
          { title: 'Poupança', value: totalSavings, change: savingsChange, pos: savingsChange !== null ? savingsChange >= 0 : null, delay: 0.15 },
        ].map(({ title, value, change, pos, delay }) => {
          const { int, dec } = formatSplit(value);
          return (
            <motion.div key={title} {...fadeUp(delay)} className={cn(card, 'p-5')}>
              <p className="text-xs text-muted-foreground font-medium mb-3 uppercase tracking-widest">{title}</p>
              {showValues ? (
                <p className="text-2xl font-bold text-foreground mb-2 truncate">
                  {int}<span className="text-muted-foreground/40 text-lg">{dec}</span>
                </p>
              ) : (
                <p className="text-2xl font-bold text-foreground mb-2">••••</p>
              )}
              {change !== null && pos !== null ? (
                <span className={cn('text-[11px] font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-0.5',
                  pos ? 'bg-emerald-500/10 text-emerald-600' : 'bg-red-500/10 text-red-500')}>
                  {pos ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                  {Math.abs(change).toFixed(1)}%
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground">Sem histórico</span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* ── Row 3: Cash flow + Donut ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Cash flow chart — 2/3 */}
        <motion.div {...fadeUp(0.1)} className={cn(card, 'lg:col-span-2 p-6 flex flex-col h-[380px]')}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-foreground">Fluxo de Caixa</h3>
            <div className="flex items-center gap-4">
              {[{ label: 'Receita', color: 'hsl(152 55% 38%)' }, { label: 'Despesa', color: 'hsl(152 45% 62%)' }].map(l => (
                <div key={l.label} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: l.color }} />
                  <span className="text-xs text-muted-foreground">{l.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 min-h-0">
            {barData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <TrendingUp className="w-9 h-9 opacity-20" />
                <p className="text-sm">Nenhuma transação neste período</p>
                <button onClick={() => setShowAdd(true)} className="text-xs text-primary hover:underline">Adicionar primeira transação</button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} barGap={6} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.4} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} width={45} />
                  <RechartsTooltip
                    cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4, radius: 8 }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 24px rgba(0,0,0,0.12)', backgroundColor: 'hsl(var(--card))', fontSize: '12px', padding: '10px 14px' }}
                    formatter={(v: number, name: string) => [formatCurrency(v), name === 'income' ? 'Receita' : 'Despesa']}
                  />
                  <Bar dataKey="income" fill="hsl(152 55% 38%)" radius={[8,8,4,4]} barSize={26} />
                  <Bar dataKey="expense" fill="hsl(152 45% 62%)" radius={[8,8,4,4]} barSize={26} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        {/* Budget donut — 1/3 */}
        <motion.div {...fadeUp(0.15)} className={cn(card, 'p-6 flex flex-col h-[380px]')}>
          <h3 className="font-bold text-base text-foreground mb-4">Por Categoria</h3>
          <div className="space-y-2 mb-4">
            {budgetData.slice(0, 4).map((entry) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                <span className="text-xs text-muted-foreground truncate flex-1">{entry.name}</span>
                {showValues && <span className="text-xs font-medium text-foreground shrink-0">{formatCurrency(entry.value)}</span>}
              </div>
            ))}
          </div>
          <div className="flex-1 flex items-center justify-center relative">
            {budgetData.length > 0 ? (
              <>
                <div className="w-36 h-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={budgetData} innerRadius={48} outerRadius={68} paddingAngle={3} dataKey="value" stroke="none">
                        {budgetData.map((_, i) => <Cell key={i} fill={budgetData[i].color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[10px] text-muted-foreground">Total</span>
                  {showValues
                    ? <span className="text-sm font-bold text-foreground">{formatCurrency(pieTotal)}</span>
                    : <span className="text-sm font-bold">••••</span>}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center">Sem despesas este mês</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* ── Row 4: Transactions + Goals ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Recent transactions — 2/3 */}
        <motion.div {...fadeUp(0.2)} className={cn(card, 'lg:col-span-2 p-6 flex flex-col')}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-foreground">Transações Recentes</h3>
            <button onClick={() => navigate('/transactions')}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg bg-secondary/60 hover:bg-secondary transition-colors">
              Ver todas <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-1">
            {transactions.slice(0, 7).map((tx: any) => {
              const acc = accounts.find((a: any) => a.id === tx.account_id);
              return (
                <div key={tx.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary/40 transition-colors group">
                  <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0',
                    tx.type === 'income' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground')}>
                    {tx.category?.icon ?? '💸'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{tx.description}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {tx.category?.name ?? 'Sem categoria'} · {new Date(tx.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                      {acc ? ` · ${acc.name}` : ''}
                    </p>
                  </div>
                  <span className={cn('text-sm font-semibold shrink-0', tx.type === 'income' ? 'text-emerald-600' : 'text-foreground')}>
                    {tx.type === 'income' ? '+' : '−'}{showValues ? formatCurrency(Number(tx.amount)) : '••••'}
                  </span>
                </div>
              );
            })}
            {transactions.length === 0 && (
              <div className="py-10 text-center text-muted-foreground text-sm">
                <p>Nenhuma transação ainda</p>
                <button onClick={() => setShowAdd(true)} className="text-xs text-primary hover:underline mt-1">Registrar primeira</button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Savings goals — 1/3 */}
        <motion.div {...fadeUp(0.25)} className={cn(card, 'p-6 flex flex-col')}>
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-base text-foreground">Metas</h3>
            <button onClick={() => navigate('/goals')}
              className="w-8 h-8 rounded-lg bg-secondary/60 hover:bg-secondary flex items-center justify-center transition-colors">
              <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
          <div className="space-y-5 flex-1">
            {goals.slice(0, 4).map((goal, i) => {
              const pct = goal.target_amount > 0 ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0;
              return (
                <div key={goal.id}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground truncate pr-2">{goal.name}</span>
                    {showValues
                      ? <span className="text-xs font-bold text-primary shrink-0">{pct.toFixed(0)}%</span>
                      : <span className="text-xs font-bold text-foreground shrink-0">••%</span>}
                  </div>
                  <div className="h-1.5 w-full bg-primary/10 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.3 + i * 0.1 }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                  {showValues && (
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {formatCurrency(goal.current_amount)} de {formatCurrency(goal.target_amount)}
                    </p>
                  )}
                </div>
              );
            })}
            {goals.length === 0 && (
              <div className="flex flex-col items-center justify-center h-32 text-center gap-2">
                <Target className="w-8 h-8 text-muted-foreground/20" />
                <p className="text-sm text-muted-foreground">Nenhuma meta definida</p>
                <button onClick={() => navigate('/goals')} className="text-xs text-primary hover:underline">Criar primeira meta</button>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <AddTransactionSheet open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default Dashboard;

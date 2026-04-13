import { useAccounts } from '@/hooks/useAccounts';
import { useTransactions } from '@/hooks/useTransactions';
import { useGoals } from '@/hooks/useGoals';
import { useProfile } from '@/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { useCategories } from '@/hooks/useCategories';
import { MonthSelector } from '@/components/MonthSelector';
import { useDashboardSummary, useMoneyFlow, useCategoryComparison } from '@/hooks/useDashboard';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import {
  ArrowUpRight, Plus,
  TrendingUp, TrendingDown,
  ChevronRight,
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, PieChart, Pie, Cell,
  ResponsiveContainer
} from 'recharts';
import { Button } from '@/components/ui/button';
import { AddTransactionSheet } from '@/components/AddTransactionSheet';
import { cn } from '@/lib/utils';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const formatCurrencyInteger = (value: number): { integer: string; decimal: string } => {
  const parts = value.toFixed(2).split('.');
  return {
    integer: parseInt(parts[0]).toLocaleString('en-US'),
    decimal: `.${parts[1]}`,
  };
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];

const Dashboard = () => {
  const { currentMonth } = useFinance();
  const { user } = useAuth();
  const { accounts, isLoading: accLoading } = useAccounts();
  const { transactions, allTransactions, isLoading: txLoading } = useTransactions(currentMonth);
  const { goals } = useGoals();
  const { categories } = useCategories();
  const { profile } = useProfile();
  const [showAdd, setShowAdd] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const showValues = !(profile?.hide_values);

  // Prefetch inteligente: dados que o Dashboard NÃO carrega mas páginas frequentes usam
  useEffect(() => {
    if (!user?.id) return;

    const month = currentMonth.getMonth() + 1;
    const year = currentMonth.getFullYear();

    // Prefetch budgets (staleTime: 1 min)
    queryClient.prefetchQuery({
      queryKey: ['budgets', user.id, month, year],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('budgets')
          .select('*, categories(name, icon, color)')
          .eq('user_id', user.id)
          .eq('month', month)
          .eq('year', year);
        if (error) throw error;
        return data;
      },
      staleTime: 60_000,
    });

    // Prefetch cards (staleTime: 2 min)
    queryClient.prefetchQuery({
      queryKey: ['credit_cards', user.id],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('credit_cards')
          .select('*')
          .eq('user_id', user.id)
          .order('sort_order');
        if (error) throw error;
        return data;
      },
      staleTime: 120_000,
    });

    // Prefetch subscriptions (staleTime: 5 min)
    queryClient.prefetchQuery({
      queryKey: ['subscriptions', user.id],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id);
        if (error) throw error;
        return data;
      },
      staleTime: 300_000,
    });

    // Prefetch reserves (staleTime: 2 min)
    queryClient.prefetchQuery({
      queryKey: ['reserves', user.id],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('reserves')
          .select('*')
          .eq('user_id', user.id);
        if (error) throw error;
        return data;
      },
      staleTime: 120_000,
    });

    // Prefetch automations (staleTime: 2 min)
    queryClient.prefetchQuery({
      queryKey: ['automations', user.id],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('automations')
          .select('*')
          .eq('user_id', user.id);
        if (error) throw error;
        return data;
      },
      staleTime: 120_000,
    });

    // Prefetch transaction_rules (staleTime: 5 min)
    queryClient.prefetchQuery({
      queryKey: ['transaction_rules', user.id],
      queryFn: async () => {
        const { data, error } = await supabase
          .from('transaction_rules')
          .select('*, categories(name, icon, color)')
          .eq('user_id', user.id);
        if (error) throw error;
        return data;
      },
      staleTime: 300_000,
    });
  }, [user?.id, currentMonth.getMonth(), currentMonth.getFullYear()]);

  const { data: summary, isLoading: summaryLoading } = useDashboardSummary(currentMonth);
  const { data: flowData, isLoading: flowLoading } = useMoneyFlow(currentMonth);

  // Dados reais do backend
  const totalBalance = summary?.total_balance ?? 0;
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const totalSavings = summary?.total_savings ?? goals.reduce((s, g) => s + g.current_amount, 0);

  // Calcular variações percentuais
  const calculateChange = (current: number, previous: number): number | null => {
    if (previous === 0) return null;
    return ((current - previous) / previous) * 100;
  };

  // Mock prevNet para cálculo de variação (idealmente viria do backend)
  const prevTotalBalance = 0;
  const prevIncome = 0;
  const prevExpense = 0;
  const prevSavings = 0;

  const totalBalanceChange = calculateChange(totalBalance, prevTotalBalance);
  const incomeChange = calculateChange(income, prevIncome);
  const expenseChange = calculateChange(expense, prevExpense);
  const savingsChange = calculateChange(totalSavings, prevSavings);

  // Dados reais para Money Flow
  const barData = useMemo(() => {
    if (flowData && flowData.length > 0) {
      return flowData;
    }
    // Fallback com dados mockados se não houver dados do backend
    return [
      { month: 'Jan', income: 9500, expense: 8200 },
      { month: 'Feb', income: 10500, expense: 12500 },
      { month: 'Mar', income: 10000, expense: 9800 },
      { month: 'Apr', income: 14000, expense: 12800 },
      { month: 'May', income: 13000, expense: 12500 },
      { month: 'Jun', income: 7500, expense: 5500 },
      { month: 'Jul', income: 8500, expense: 6222 },
    ];
  }, [flowData]);

  // Dados reais para Budget (despesas por categoria)
  const expenseTxs = transactions.filter((t: any) => t.type === 'expense' && !t.exclude_from_reports);
  const categoryMap: Record<string, number> = {};
  expenseTxs.forEach((tx: any) => {
    const catName = tx.category?.name || 'Outros';
    categoryMap[catName] = (categoryMap[catName] || 0) + Number(tx.amount);
  });

  const budgetData = useMemo(() => {
    const colors = [
      'hsl(152 100% 50%)',   // Verde principal
      'hsl(152 80% 60%)',    // Verde claro
      'hsl(152 60% 70%)',    // Verde muito claro
      'hsl(240 5% 25%)',     // Preto
      'hsl(240 5% 40%)',     // Cinza escuro
      'hsl(240 5% 60%)',     // Cinza
    ];
    
    return Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([name, value], index) => ({
        name,
        value,
        color: colors[index % colors.length],
      }));
  }, [transactions]);

  const pieTotal = budgetData.reduce((s, d) => s + d.value, 0);

  const firstName = profile?.full_name?.split(' ')[0] || 'Usuário';
  const isLoading = accLoading || txLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 rounded-3xl" />)}
        </div>
      </div>
    );
  }

  // Card Component - usando cores do tema
  const SummaryCard = ({
    title,
    value,
    change,
    isPositive,
    delay = 0
  }: {
    title: string;
    value: number;
    change: number | null;
    isPositive: boolean | null;
    delay?: number;
  }) => {
    const { integer, decimal } = formatCurrencyInteger(value);

    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration: 0.3 }}
        className="bg-card rounded-3xl p-5 border border-border hover:border-border/80 transition-all duration-200"
      >
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-foreground font-semibold text-sm">{title}</h3>
        </div>
        <div className="mb-3">
          {showValues ? (
            <h2 className="text-[28px] font-bold tracking-tight text-foreground leading-tight">
              <span>${integer}</span>
              <span className="text-muted-foreground/40">{decimal}</span>
            </h2>
          ) : (
            <h2 className="text-[28px] font-bold tracking-tight text-foreground leading-tight">••••••</h2>
          )}
        </div>
        {change !== null && isPositive !== null ? (
          <div className="flex items-center gap-2">
            <span className={cn(
              "text-xs font-medium px-2 py-1 rounded-full inline-flex items-center gap-0.5",
              isPositive ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
            )}>
              {isPositive ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )} {Math.abs(change).toFixed(1)}%
            </span>
            <span className="text-xs text-muted-foreground">vs last month</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">—</span>
          </div>
        )}
      </motion.div>
    );
  };

  // Money Flow Chart
  const MoneyFlowChart = () => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="bg-card rounded-3xl p-6 border border-border hover:border-border/80 transition-all duration-200 h-[420px] flex flex-col"
      >
        {/* Header com título e controles */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-foreground">Money flow</h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'hsl(var(--primary))' }} />
              <span className="text-xs text-muted-foreground">Income</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: 'hsl(152 80% 55%)' }} />
              <span className="text-xs text-muted-foreground">Expense</span>
            </div>
          </div>
        </div>
        
        {/* Gráfico */}
        <div className="flex-1 w-full min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} barGap={6} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.3} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                width={55}
              />
              <RechartsTooltip
                cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid hsl(var(--border))',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  backgroundColor: 'hsl(var(--card))',
                  fontSize: '12px',
                  padding: '10px 14px',
                  color: 'hsl(var(--foreground))'
                }}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === 'income' ? 'Income' : 'Expense'
                ]}
              />
              <Bar
                dataKey="income"
                fill="hsl(var(--primary))"
                radius={[8, 8, 4, 4]}
                barSize={28}
              />
              <Bar
                dataKey="expense"
                fill="hsl(152 80% 55%)"
                radius={[8, 8, 4, 4]}
                barSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    );
  };

  // Budget Donut Chart
  const BudgetChart = () => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.3 }}
        className="bg-card rounded-3xl p-6 border border-border hover:border-border/80 transition-all duration-200 h-[420px] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-foreground">Budget</h3>
        </div>
        
        {/* Conteúdo */}
        <div className="flex-1 flex flex-col gap-4">
          {/* Legenda */}
          <div className="flex flex-col gap-2">
            {budgetData.map((entry, index) => (
              <div key={index} className="flex items-center gap-2">
                <div
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-xs text-muted-foreground truncate">{entry.name}</span>
              </div>
            ))}
          </div>

          {/* Donut Chart centralizado */}
          <div className="flex-1 flex items-center justify-center relative">
            <div className="w-36 h-36 relative">
              {budgetData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={budgetData}
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                        stroke="hsl(var(--card))"
                        strokeWidth={2}
                      >
                        {budgetData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Centro do donut */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-[10px] text-muted-foreground mb-0.5">Total for month</span>
                    <div className="text-center">
                      {showValues ? (
                        <>
                          <span className="text-xl font-bold text-foreground">${pieTotal.toLocaleString('en-US')}</span>
                          <span className="text-muted-foreground/40 text-sm">.00</span>
                        </>
                      ) : (
                        <span className="text-xl font-bold text-foreground">••••</span>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  Sem dados
                </div>
              )}
            </div>
            
            {/* Badge flutuante - calcula maior categoria */}
            {budgetData.length > 0 && (
              <div className="absolute -top-2 right-4 bg-card rounded-full px-3 py-2 shadow-lg border border-border">
                <div className="text-center">
                  <div className="text-[10px] text-muted-foreground">
                    {budgetData[0]?.value > 0 ? `${((budgetData[0].value / pieTotal) * 100).toFixed(0)}%` : '0%'}
                  </div>
                  <div className="text-xs font-semibold text-foreground">
                    ${budgetData[0]?.value ?? 0}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  // Recent Transactions Table
  const RecentTransactions = () => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.3 }}
        className="bg-card rounded-3xl p-6 border border-border hover:border-border/80 transition-all duration-200 h-[420px] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-foreground">Recent transactions</h3>
          <button
            onClick={() => navigate('/transactions')}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg border border-border hover:bg-secondary/50 transition-colors h-[30px]"
          >
            See all
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Header da tabela */}
        <div className="grid grid-cols-12 text-[11px] font-semibold text-primary/70 uppercase tracking-wider px-4 py-2.5 bg-primary/5 rounded-xl mb-2">
          <div className="col-span-2">Date</div>
          <div className="col-span-2 text-right">Amount</div>
          <div className="col-span-3 pl-2">Payment name</div>
          <div className="col-span-3">Method</div>
          <div className="col-span-2">Category</div>
        </div>

        {/* Linhas da tabela */}
        <div className="flex-1 overflow-y-auto space-y-1">
          {transactions.slice(0, 5).map((tx: any) => {
            const linkedAccount = accounts.find(a => a.id === tx.account_id);
            const method = linkedAccount?.name || 'Direto';
            const category = tx.category?.name || 'Sem categoria';

            return (
              <div
                key={tx.id}
                className="grid grid-cols-12 items-center px-4 py-2.5 hover:bg-secondary/30 rounded-xl transition-colors text-sm"
              >
                <div className="col-span-2 text-muted-foreground text-xs">
                  {new Date(tx.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: '2-digit'
                  })} {new Date(tx.date).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                  })}
                </div>
                <div className="col-span-2 text-right font-semibold text-sm text-foreground">
                  {tx.type === 'income' ? '+' : '-'} {showValues ? `$${Number(tx.amount).toFixed(0)}` : '••••'}
                </div>
                <div className="col-span-3 pl-2 font-medium text-sm text-foreground truncate">{tx.description}</div>
                <div className="col-span-3 text-muted-foreground text-xs truncate">{method}</div>
                <div className="col-span-2 text-muted-foreground text-xs truncate">{category}</div>
              </div>
            );
          })}
          {transactions.length === 0 && (
            <div className="py-8 text-center text-muted-foreground text-sm">
              Nenhuma transação encontrada
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  // Saving Goals
  const SavingGoals = () => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.3 }}
        className="bg-card rounded-3xl p-6 border border-border hover:border-border/80 transition-all duration-200 h-[420px] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-lg text-foreground">Saving goals</h3>
          <button
            onClick={() => navigate('/goals')}
            className="w-8 h-8 rounded-full border border-border flex items-center justify-center hover:bg-secondary/50 transition-colors"
          >
            <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Lista de metas com scroll */}
        <div className="flex-1 overflow-y-auto space-y-5 pr-1">
          {goals.slice(0, 4).map((goal, index) => {
            const pct = goal.target_amount > 0 ? Math.min((goal.current_amount / goal.target_amount) * 100, 100) : 0;

            return (
              <div key={goal.id}>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-sm text-foreground truncate pr-2">{goal.name}</span>
                  {showValues ? (
                    <span className="text-sm font-bold text-primary flex-shrink-0">
                      ${goal.target_amount.toLocaleString('en-US')}
                    </span>
                  ) : (
                    <span className="text-sm font-bold text-foreground flex-shrink-0">••••</span>
                  )}
                </div>
                <div className="relative h-6 w-full bg-primary/10 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
                    className="absolute top-0 left-0 h-full rounded-full flex items-center pl-2.5"
                    style={{ backgroundColor: 'hsl(var(--primary))' }}
                  >
                    <span className="text-[11px] font-semibold text-primary-foreground">{pct.toFixed(0)}%</span>
                  </motion.div>
                </div>
              </div>
            );
          })}
          {goals.length === 0 && (
            <div className="py-8 text-center text-muted-foreground text-sm">
              Nenhuma meta definida
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-end">
        <Button
          onClick={() => setShowAdd(true)}
          className="h-10 px-5 gap-2 rounded-full bg-primary text-primary-foreground font-medium shadow-sm hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 inline-flex items-center shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Nova Transação</span>
        </Button>
      </div>

      {/* Cards Summary - 4 colunas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <SummaryCard
          title="Total balance"
          value={totalBalance}
          change={totalBalanceChange}
          isPositive={totalBalanceChange !== null ? totalBalanceChange >= 0 : null}
          delay={0}
        />
        <SummaryCard
          title="Income"
          value={income}
          change={incomeChange}
          isPositive={incomeChange !== null ? incomeChange >= 0 : null}
          delay={0.05}
        />
        <SummaryCard
          title="Expense"
          value={expense}
          change={expenseChange}
          isPositive={expenseChange !== null ? expenseChange <= 0 : null}
          delay={0.1}
        />
        <SummaryCard
          title="Total savings"
          value={totalSavings}
          change={savingsChange}
          isPositive={savingsChange !== null ? savingsChange >= 0 : null}
          delay={0.15}
        />
      </div>

      {/* Money Flow + Budget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <MoneyFlowChart />
        </div>
        <div className="lg:col-span-1">
          <BudgetChart />
        </div>
      </div>

      {/* Recent Transactions + Saving Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <RecentTransactions />
        </div>
        <div className="lg:col-span-1">
          <SavingGoals />
        </div>
      </div>

      <AddTransactionSheet open={showAdd} onOpenChange={setShowAdd} />
    </div>
  );
};

export default Dashboard;

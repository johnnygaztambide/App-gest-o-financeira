import React from 'react';
import { PillBar } from '@/shared/components/PillBar';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/format';
import { motion } from 'framer-motion';
import {
  TrendingUp, TrendingDown, DollarSign, PiggyBank,
  CreditCard, Target, BarChart3, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';

const COLORS = ['#00FF7F', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#10B981'];

export default function AdminFinancePage() {
  // Monthly income vs expense (last 12 months)
  const { data: monthly, isLoading: loadingMonthly } = useQuery({
    queryKey: ['admin-finance-monthly'],
    queryFn: async () => {
      const since = new Date();
      since.setMonth(since.getMonth() - 11);
      since.setDate(1);
      const { data } = await supabase
        .from('transactions')
        .select('type, amount, date')
        .gte('date', since.toISOString().split('T')[0]);

      const monthNames = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
      const map: Record<string, { month: string; income: number; expense: number; net: number }> = {};
      for (let i = 0; i < 12; i++) {
        const d = new Date(since); d.setMonth(since.getMonth() + i);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        map[key] = { month: monthNames[d.getMonth()], income: 0, expense: 0, net: 0 };
      }
      (data ?? []).forEach(tx => {
        const d = new Date(tx.date);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        if (!map[key]) return;
        if (tx.type === 'income') map[key].income += Number(tx.amount);
        else map[key].expense += Number(tx.amount);
      });
      return Object.values(map).map(m => ({ ...m, net: m.income - m.expense }));
    },
    staleTime: 60_000,
  });

  // Category breakdown (expenses)
  const { data: categoryBreakdown, isLoading: loadingCats } = useQuery({
    queryKey: ['admin-finance-categories'],
    queryFn: async () => {
      const { data } = await supabase
        .from('transactions')
        .select('amount, type, categories(name, color)')
        .eq('type', 'expense');
      const map: Record<string, { name: string; value: number; color: string }> = {};
      (data ?? []).forEach(tx => {
        const cat = (tx.categories as any);
        const key = cat?.name ?? 'Sem categoria';
        if (!map[key]) map[key] = { name: key, value: 0, color: cat?.color ?? '#6B7280' };
        map[key].value += Number(tx.amount);
      });
      return Object.values(map).sort((a, b) => b.value - a.value).slice(0, 8);
    },
    staleTime: 60_000,
  });

  // Top summary stats
  const { data: summary } = useQuery({
    queryKey: ['admin-finance-summary'],
    queryFn: async () => {
      const thisMonth = new Date();
      const firstDay = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 1).toISOString().split('T')[0];
      const lastMonth = new Date(thisMonth.getFullYear(), thisMonth.getMonth() - 1, 1);
      const lastMonthFirst = lastMonth.toISOString().split('T')[0];
      const lastMonthLast = new Date(thisMonth.getFullYear(), thisMonth.getMonth(), 0).toISOString().split('T')[0];

      const [thisMonthData, lastMonthData, totals] = await Promise.all([
        supabase.from('transactions').select('type, amount').gte('date', firstDay),
        supabase.from('transactions').select('type, amount').gte('date', lastMonthFirst).lte('date', lastMonthLast),
        supabase.from('transactions').select('type, amount'),
      ]);

      const calc = (rows: any[]) => ({
        income: rows.filter(r => r.type === 'income').reduce((s, r) => s + Number(r.amount), 0),
        expense: rows.filter(r => r.type === 'expense').reduce((s, r) => s + Number(r.amount), 0),
      });

      const current = calc(thisMonthData.data ?? []);
      const last = calc(lastMonthData.data ?? []);
      const all = calc(totals.data ?? []);

      const pct = (a: number, b: number) => b === 0 ? 0 : ((a - b) / b) * 100;

      return {
        currentIncome: current.income,
        currentExpense: current.expense,
        currentNet: current.income - current.expense,
        incomeGrowth: pct(current.income, last.income),
        expenseGrowth: pct(current.expense, last.expense),
        totalIncome: all.income,
        totalExpense: all.expense,
        totalNet: all.income - all.expense,
      };
    },
    staleTime: 60_000,
  });

  const kpis = summary ? [
    { label: 'Receita este mês', value: summary.currentIncome, growth: summary.incomeGrowth, icon: TrendingUp, color: 'text-income' },
    { label: 'Despesa este mês', value: summary.currentExpense, growth: summary.expenseGrowth, icon: TrendingDown, color: 'text-expense', invertGrowth: true },
    { label: 'Saldo este mês', value: summary.currentNet, icon: DollarSign, color: summary.currentNet >= 0 ? 'text-income' : 'text-expense' },
    { label: 'Saldo total acumulado', value: summary.totalNet, icon: PiggyBank, color: summary.totalNet >= 0 ? 'text-income' : 'text-expense' },
  ] : [];

  return (
    <AdminLayout>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Visão Financeira Global</h2>
          <p className="text-muted-foreground text-sm mt-1">Consolidado de todas as transações da plataforma.</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {!summary ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)
          ) : kpis.map((kpi, i) => {
            const Icon = kpi.icon;
            const isPositiveGrowth = kpi.invertGrowth ? (kpi.growth ?? 0) <= 0 : (kpi.growth ?? 0) >= 0;
            return (
              <motion.div key={kpi.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="border border-border  bg-card/50">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-xs text-muted-foreground">{kpi.label}</p>
                      <Icon className={`w-4 h-4 ${kpi.color}`} />
                    </div>
                    <p className={`text-xl font-bold ${kpi.color}`}>{formatCurrency(kpi.value)}</p>
                    {kpi.growth !== undefined && (
                      <div className={`flex items-center gap-1 mt-1 text-xs ${isPositiveGrowth ? 'text-income' : 'text-expense'}`}>
                        {isPositiveGrowth ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {Math.abs(kpi.growth).toFixed(1)}% vs mês ant.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Monthly chart */}
        <Card className="border border-border  bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Receitas vs Despesas — Últimos 12 meses</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingMonthly ? <Skeleton className="h-72 w-full rounded-xl" /> : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthly ?? []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false}
                    tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : String(v)} />
                  <Tooltip
                    formatter={(v: number, name: string) => [formatCurrency(v), name === 'income' ? 'Receita' : name === 'expense' ? 'Despesa' : 'Saldo']}
                    contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 12 }}
                  />
                  <Legend formatter={v => v === 'income' ? 'Receita' : v === 'expense' ? 'Despesa' : 'Saldo'} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="income" barSize={26} shape={<PillBar barColor="hsl(var(--income))" />} />
                  <Bar dataKey="expense" barSize={26} shape={<PillBar barColor="hsl(var(--expense))" />} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Net balance trend */}
        <Card className="border border-border  bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Saldo Líquido Mensal</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingMonthly ? <Skeleton className="h-56 w-full rounded-xl" /> : (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthly ?? []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false}
                    tickFormatter={v => v >= 1000 || v <= -1000 ? `${(v/1000).toFixed(0)}k` : String(v)} />
                  <Tooltip
                    formatter={(v: number) => [formatCurrency(v), 'Saldo']}
                    contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 12 }}
                  />
                  <Area type="monotone" dataKey="net" stroke="hsl(var(--primary))" fill="url(#netGrad)" strokeWidth={2} dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Category breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border border-border  bg-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Top Categorias de Despesa</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingCats ? <Skeleton className="h-56 w-full rounded-xl" /> : (() => {
                const categoryTotal = categoryBreakdown ? categoryBreakdown.reduce((sum, item) => sum + item.value, 0) : 0;
                const formattedTotal = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(categoryTotal);
                
                const activeSlices = (categoryBreakdown ?? []).filter(d => d.value > 0);
                const N = activeSlices.length;
                const paddingAngle = N > 1 ? 6 : 0;
                const minSliceAngle = 32;
                const totalPadding = N * paddingAngle;
                const availableAngle = 360 - totalPadding;

                const minAngleSum = N * minSliceAngle;
                const slices = activeSlices.map((entry) => {
                  let sliceAngle = minSliceAngle;
                  if (availableAngle > minAngleSum && categoryTotal > 0) {
                    const remainingAngle = availableAngle - minAngleSum;
                    sliceAngle = minSliceAngle + remainingAngle * (entry.value / categoryTotal);
                  } else {
                    sliceAngle = categoryTotal > 0 ? (entry.value / categoryTotal) * availableAngle : availableAngle;
                  }
                  return { ...entry, sliceAngle };
                });

                let currentAngle = 90;
                const slicesWithAngles = slices.map((entry) => {
                  const startAngle = currentAngle;
                  const endAngle = currentAngle - entry.sliceAngle;
                  currentAngle = endAngle - paddingAngle;
                  return { ...entry, startAngle, endAngle };
                });

                return (
                  <div className="flex items-center justify-center relative w-40 h-40 mx-auto my-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        {slicesWithAngles.map((entry, index) => {
                          let animationBegin = 0;
                          for (let j = 0; j < index; j++) {
                            const prev = slicesWithAngles[j];
                            const prevDuration = Math.max(200, Math.round((prev.sliceAngle / 360) * 600));
                            animationBegin += prevDuration + 50;
                          }
                          const duration = Math.max(200, Math.round((entry.sliceAngle / 360) * 600));

                          return (
                            <Pie
                              key={entry.name}
                              data={[{ name: entry.name, value: entry.value }]}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={48}
                              outerRadius={74}
                              startAngle={entry.startAngle}
                              endAngle={entry.endAngle}
                              fill={entry.color || COLORS[index % COLORS.length]}
                              stroke="none"
                              cornerRadius={13}
                              animationBegin={animationBegin}
                              animationDuration={duration}
                              isAnimationActive={true}
                            />
                          );
                        })}
                        <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[9px] text-muted-foreground/60 uppercase tracking-widest font-bold mb-1">Total Gasto</span>
                      <span className="text-base font-bold text-foreground leading-none">{formattedTotal}</span>
                    </div>
                  </div>
                );
              })()}
            </CardContent>
          </Card>

          <Card className="border border-border  bg-card/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Ranking de Categorias</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingCats ? (
                <div className="space-y-3">{Array.from({length:5}).map((_,i) => <Skeleton key={i} className="h-8 w-full rounded-lg" />)}</div>
              ) : (
                <div className="space-y-3">
                  {(categoryBreakdown ?? []).map((cat, i) => {
                    const max = categoryBreakdown?.[0]?.value ?? 1;
                    return (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground w-4">#{i+1}</span>
                            <span className="font-medium">{cat.name}</span>
                          </div>
                          <span className="font-semibold text-expense">{formatCurrency(cat.value)}</span>
                        </div>
                        <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${(cat.value/max)*100}%`, backgroundColor: cat.color || COLORS[i % COLORS.length] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </AdminLayout>
  );
}



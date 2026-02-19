import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FileText, TrendingUp, TrendingDown, Target, DollarSign, ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useTransactions } from '@/hooks/useTransactions';
import { useCategories } from '@/hooks/useCategories';
import { useBudgets } from '@/hooks/useBudgets';
import { useGoals } from '@/hooks/useGoals';
import { useToast } from '@/hooks/use-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
const COLORS = ['#7C3AED', '#3b82f6', '#f97316', '#ef4444', '#10b981', '#ec4899', '#06b6d4'];

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export default function MonthlyDigestPage() {
  const { allTransactions, isLoading } = useTransactions();
  const { categories } = useCategories();
  const { budgets } = useBudgets();
  const { goals } = useGoals();
  const { toast } = useToast();

  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth() - 1, 1));

  const month = viewDate.getMonth();
  const year = viewDate.getFullYear();
  const prevMonth = new Date(year, month - 1, 1);

  const monthTxs = useMemo(() => allTransactions.filter((t: any) => {
    const d = new Date(t.date);
    return d.getMonth() === month && d.getFullYear() === year && !t.exclude_from_reports;
  }), [allTransactions, month, year]);

  const prevMonthTxs = useMemo(() => allTransactions.filter((t: any) => {
    const d = new Date(t.date);
    return d.getMonth() === prevMonth.getMonth() && d.getFullYear() === prevMonth.getFullYear() && !t.exclude_from_reports;
  }), [allTransactions, prevMonth]);

  const income = monthTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const expense = monthTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const balance = income - expense;
  const prevExpense = prevMonthTxs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount), 0);
  const prevIncome = prevMonthTxs.filter((t: any) => t.type === 'income').reduce((s: number, t: any) => s + Number(t.amount), 0);

  const expenseByCategory = useMemo(() => {
    const map: Record<string, { name: string; value: number; icon: string }> = {};
    monthTxs.filter((t: any) => t.type === 'expense').forEach((t: any) => {
      const name = t.category?.name ?? 'Sem categoria';
      const icon = t.category?.icon ?? '📦';
      if (!map[name]) map[name] = { name, value: 0, icon };
      map[name].value += Number(t.amount);
    });
    return Object.values(map).sort((a, b) => b.value - a.value);
  }, [monthTxs]);

  const monthBudgets = budgets.filter(b => b.month === month + 1 && b.year === year);
  const bustedBudgets = monthBudgets.filter(b => {
    const cat = categories.find(c => c.id === b.category_id);
    const spent = expenseByCategory.find(e => e.name === cat?.name)?.value ?? 0;
    return spent > Number(b.planned_amount);
  });

  const goalsWithProgress = goals.filter(g => Number(g.target_amount) > 0);
  const completedGoals = goalsWithProgress.filter(g => Number(g.current_amount) >= Number(g.target_amount));

  // Insights
  const insights: string[] = [];
  if (balance > 0) insights.push(`✅ Você teve saldo positivo de ${fmt(balance)} em ${MONTHS[month]}.`);
  else insights.push(`⚠️ Você gastou ${fmt(Math.abs(balance))} a mais do que recebeu em ${MONTHS[month]}.`);
  if (prevExpense > 0) {
    const diff = expense - prevExpense;
    if (diff < 0) insights.push(`📉 Seus gastos caíram ${((Math.abs(diff) / prevExpense) * 100).toFixed(1)}% em relação ao mês anterior.`);
    else if (diff > 0) insights.push(`📈 Seus gastos aumentaram ${((diff / prevExpense) * 100).toFixed(1)}% em relação ao mês anterior.`);
  }
  if (bustedBudgets.length > 0) insights.push(`🚨 ${bustedBudgets.length} orçamento${bustedBudgets.length > 1 ? 's' : ''} estourado${bustedBudgets.length > 1 ? 's' : ''} no mês.`);
  if (completedGoals.length > 0) insights.push(`🏆 ${completedGoals.length} meta${completedGoals.length > 1 ? 's' : ''} atingida${completedGoals.length > 1 ? 's' : ''}!`);
  if (expenseByCategory[0]) insights.push(`💸 Maior gasto: ${expenseByCategory[0].name} (${fmt(expenseByCategory[0].value)}).`);

  const handleShare = () => {
    const text = `📊 *Relatório Financeiro — ${MONTHS[month]}/${year}*\n\n` +
      `💰 Receitas: ${fmt(income)}\n💸 Despesas: ${fmt(expense)}\n📈 Saldo: ${fmt(balance)}\n\n` +
      `*Insights:*\n${insights.join('\n')}`;
    navigator.clipboard.writeText(text);
    toast({ title: 'Relatório copiado', description: 'Cole onde preferir.' });
  };

  if (isLoading) return <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}</div>;

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display">Relatório Mensal</h1>
          <p className="text-muted-foreground text-sm">Resumo completo da sua vida financeira</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-semibold text-sm min-w-28 text-center">{MONTHS[month]} {year}</span>
          <Button variant="outline" size="icon" className="h-8 w-8" disabled={viewDate >= new Date(today.getFullYear(), today.getMonth(), 1)} onClick={() => setViewDate(new Date(year, month + 1, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare} className="gap-2"><Share2 className="h-3.5 w-3.5" /> Compartilhar</Button>
        </div>
      </motion.div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Receitas', value: income, prev: prevIncome, color: 'text-emerald-500', bg: 'from-emerald-500/10 to-emerald-500/5', Icon: TrendingUp },
          { label: 'Despesas', value: expense, prev: prevExpense, color: 'text-destructive', bg: 'from-destructive/10 to-destructive/5', Icon: TrendingDown },
          { label: 'Saldo', value: balance, prev: prevIncome - prevExpense, color: balance >= 0 ? 'text-primary' : 'text-destructive', bg: 'from-primary/10 to-primary/5', Icon: DollarSign },
        ].map((c, i) => {
          const diff = c.prev !== 0 ? ((c.value - c.prev) / Math.abs(c.prev) * 100).toFixed(1) : null;
          return (
            <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
              <Card className={`border-0 bg-gradient-to-br ${c.bg}`}>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl bg-white/10`}><c.Icon className={`h-5 w-5 ${c.color}`} /></div>
                    <div>
                      <p className="text-xs text-muted-foreground">{c.label}</p>
                      <p className={`text-xl font-bold ${c.color}`}>{fmt(c.value)}</p>
                    </div>
                  </div>
                  {diff && <p className="text-xs text-muted-foreground mt-2">vs mês anterior: <span className={Number(diff) < 0 && c.label !== 'Despesas' ? 'text-destructive' : Number(diff) > 0 && c.label === 'Despesas' ? 'text-destructive' : 'text-emerald-500'}>{Number(diff) > 0 ? '+' : ''}{diff}%</span></p>}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Insights */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2">💡 Insights do Mês</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {insights.map((insight, i) => (
            <p key={i} className="text-sm text-foreground">{insight}</p>
          ))}
          {insights.length === 0 && <p className="text-sm text-muted-foreground">Nenhum dado suficiente para gerar insights.</p>}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Gastos por Categoria</CardTitle></CardHeader>
          <CardContent>
            {expenseByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={expenseByCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {expenseByCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-sm text-muted-foreground text-center py-8">Sem dados</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Top Categorias</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {expenseByCategory.slice(0, 6).map((cat, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-sm">{cat.name}</span>
                </div>
                <span className="text-sm font-semibold">{fmt(cat.value)}</span>
              </div>
            ))}
            {expenseByCategory.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Sem despesas no período</p>}
          </CardContent>
        </Card>
      </div>

      {/* Goals & Budgets summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Metas</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {goalsWithProgress.slice(0, 4).map(g => {
              const pct = Math.min(100, (Number(g.current_amount) / Number(g.target_amount)) * 100);
              return (
                <div key={g.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>{g.name}</span>
                    <span className={pct >= 100 ? 'text-emerald-500 font-semibold' : 'text-muted-foreground'}>{pct.toFixed(0)}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: g.color }} />
                  </div>
                </div>
              );
            })}
            {goalsWithProgress.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhuma meta cadastrada</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Orçamentos</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {monthBudgets.slice(0, 5).map(b => {
              const cat = categories.find(c => c.id === b.category_id);
              const spent = expenseByCategory.find(e => e.name === cat?.name)?.value ?? 0;
              const pct = Number(b.planned_amount) > 0 ? (spent / Number(b.planned_amount)) * 100 : 0;
              const busted = pct > 100;
              return (
                <div key={b.id} className="flex items-center justify-between">
                  <span className="text-sm">{cat?.name ?? 'Sem categoria'}</span>
                  <Badge variant={busted ? 'destructive' : pct > 80 ? 'secondary' : 'outline'} className="text-xs">
                    {pct.toFixed(0)}%
                  </Badge>
                </div>
              );
            })}
            {monthBudgets.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Nenhum orçamento no mês</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

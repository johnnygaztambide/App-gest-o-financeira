import React from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminStats } from '@/hooks/useAdminStats';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users, TrendingUp, ArrowUpRight, Activity,
  ShoppingCart, UserCheck, Loader2, AlertTriangle,
  DollarSign, TrendingDown, Percent,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import { motion } from 'framer-motion';

const KpiCard = ({
  title, value, icon: Icon, sub, color = 'bg-primary', delay = 0, isCurrency = false, isPercent = false
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  sub?: string;
  color?: string;
  delay?: number;
  isCurrency?: boolean;
  isPercent?: boolean;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
  >
    <Card className="overflow-hidden border-none shadow-lg bg-card/50 backdrop-blur-sm relative group hover:shadow-xl transition-all duration-300">
      <div className={`absolute top-0 left-0 w-1 h-full ${color.replace('bg-', 'bg-')}`} />
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">{title}</p>
            <p className="text-3xl font-bold tracking-tight text-foreground">
              {isCurrency
                ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value))
                : isPercent
                  ? `${Number(value).toFixed(1)}%`
                  : typeof value === 'number' ? value.toLocaleString('pt-BR') : value}
            </p>
            {sub && (
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-primary/5 text-muted-foreground border border-primary/5">
                  {sub}
                </span>
              </div>
            )}
          </div>
          <div className={`p-4 rounded-2xl ${color.replace('bg-', 'bg-').replace('primary', 'primary/10 text-primary').replace('emerald-500', 'emerald-500/10 text-emerald-500').replace('blue-500', 'blue-500/10 text-blue-500').replace('violet-500', 'violet-500/10 text-violet-500').replace('amber-500', 'amber-500/10 text-amber-500').replace('rose-500', 'rose-500/10 text-rose-500')} group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

export default function AdminDashboardPage() {
  const { data: metrics, isLoading, error } = useAdminStats();

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-10 w-10 animate-spin text-primary/50" />
        </div>
      </AdminLayout>
    );
  }

  if (error || !metrics) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">Erro ao carregar dados</h3>
            <p className="text-sm text-muted-foreground max-w-xs">Não foi possível carregar as métricas administrativas. Verifique seus privilégios.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const featureUsage = [
    { name: 'Transações', total: metrics.total_transactions },
    { name: 'Categorias', total: metrics.total_categories },
    { name: 'Contas', total: metrics.total_accounts },
    { name: 'Orçamentos', total: metrics.total_budgets },
    { name: 'Metas', total: metrics.total_goals },
    { name: 'Reservas', total: metrics.total_reserves },
    { name: 'Cartões', total: metrics.total_cards },
    { name: 'Eventos', total: metrics.total_events },
    { name: 'Dívidas', total: metrics.total_debts },
    { name: 'Hábitos', total: metrics.total_habits },
    { name: 'Assinaturas', total: metrics.total_subscriptions },
  ].sort((a, b) => b.total - a.total);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  return (
    <AdminLayout>
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="space-y-8"
      >
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tight">Visão Geral da Plataforma</h2>
          <p className="text-muted-foreground">Monitoramento de métricas em tempo real.</p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <KpiCard
            title="Total Usuários"
            value={metrics.total_users}
            icon={Users}
            sub="Base total"
            color="bg-primary"
            delay={0.1}
          />
          <KpiCard
            title="Receita Global"
            value={metrics.total_income}
            icon={DollarSign}
            sub="Soma de todos os ganhos"
            color="bg-emerald-500"
            delay={0.2}
            isCurrency
          />
          <KpiCard
            title="Despesa Global"
            value={metrics.total_expense}
            icon={TrendingDown}
            sub="Soma de todos os gastos"
            color="bg-rose-500"
            delay={0.3}
            isCurrency
          />
          <KpiCard
            title="Crescimento MoM"
            value={metrics.mom_growth || 0}
            icon={TrendingUp}
            sub="Comparado ao mês ant."
            color="bg-violet-500"
            delay={0.4}
            isPercent
          />
          <KpiCard
            title="Usuários Ativos"
            value={metrics.active_users_30d}
            icon={UserCheck}
            sub="Últimos 30 dias"
            color="bg-blue-500"
            delay={0.5}
          />
          <KpiCard
            title="Taxa de Churn"
            value={metrics.churn_rate || 0}
            icon={Percent}
            sub="Inativos (30 dias+)"
            color="bg-amber-500"
            delay={0.6}
            isPercent
          />
          <KpiCard
            title="Novos Usuários"
            value={metrics.new_users_7d}
            icon={ArrowUpRight}
            sub="Últimos 7 dias"
            color="bg-sky-500"
            delay={0.7}
          />
          <KpiCard
            title="Total Transações"
            value={metrics.total_transactions}
            icon={Activity}
            sub="Volume total"
            color="bg-slate-500"
            delay={0.8}
          />
        </div>

        {/* Feature usage chart */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 }}
        >
          <Card className="border-none shadow-lg bg-card/50 backdrop-blur-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="space-y-0.5">
                <CardTitle className="text-xl font-bold">Uso por Funcionalidade</CardTitle>
                <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">Distribuição de cadastros</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featureUsage} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      tickLine={false}
                      axisLine={false}
                      angle={-45}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
                    />
                    <Tooltip
                      cursor={{ fill: 'hsl(var(--primary)/0.05)' }}
                      contentStyle={{
                        background: 'hsl(var(--popover))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '12px',
                        boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                        padding: '12px'
                      }}
                      itemStyle={{ color: 'hsl(var(--foreground))', fontWeight: '600' }}
                      formatter={(v: number) => [v.toLocaleString('pt-BR'), 'Registros']}
                    />
                    <Bar
                      dataKey="total"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={40}
                    >
                      {featureUsage.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(var(--primary) / ${0.3 + (index / featureUsage.length) * 0.7})`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AdminLayout>
  );
}

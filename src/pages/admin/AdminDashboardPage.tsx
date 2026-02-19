import React from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminStats } from '@/hooks/useAdminStats';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Users, TrendingUp, ArrowUpRight, Activity,
  ShoppingCart, UserCheck, Loader2, AlertTriangle,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const KpiCard = ({
  title, value, icon: Icon, sub, color = 'text-primary',
}: {
  title: string;
  value: string | number;
  icon: React.ElementType;
  sub?: string;
  color?: string;
}) => (
  <Card>
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold text-foreground mt-1">{value.toLocaleString('pt-BR')}</p>
          {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
        </div>
        <div className={`p-3 rounded-xl bg-primary/10 ${color}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function AdminDashboardPage() {
  const { data: metrics, isLoading, error } = useAdminStats();

  if (isLoading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  if (error || !metrics) {
    return (
      <AdminLayout title="Dashboard">
        <div className="flex flex-col items-center justify-center h-64 gap-3 text-muted-foreground">
          <AlertTriangle className="h-8 w-8" />
          <p>Erro ao carregar métricas. Verifique se você é admin.</p>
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

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-8">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            title="Total de Usuários"
            value={metrics.total_users}
            icon={Users}
            sub="Todos os cadastros"
          />
          <KpiCard
            title="Usuários Ativos (30d)"
            value={metrics.active_users_30d}
            icon={UserCheck}
            sub="Com transação nos últimos 30 dias"
            color="text-emerald-500"
          />
          <KpiCard
            title="Total de Transações"
            value={metrics.total_transactions}
            icon={Activity}
            sub="Toda a plataforma"
            color="text-blue-500"
          />
          <KpiCard
            title="Transações Este Mês"
            value={metrics.transactions_this_month}
            icon={TrendingUp}
            sub="Mês atual"
            color="text-violet-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <KpiCard
            title="Novos Usuários (7d)"
            value={metrics.new_users_7d}
            icon={ArrowUpRight}
            sub="Cadastros nos últimos 7 dias"
            color="text-amber-500"
          />
          <KpiCard
            title="Total de Features em Uso"
            value={featureUsage.reduce((a, b) => a + b.total, 0)}
            icon={ShoppingCart}
            sub="Registros em todas as features"
            color="text-rose-500"
          />
        </div>

        {/* Feature usage chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Uso por Feature</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={featureUsage} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  tickLine={false}
                  axisLine={false}
                  angle={-30}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--popover-foreground))',
                  }}
                  formatter={(v: number) => [v.toLocaleString('pt-BR'), 'Registros']}
                />
                <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

import React from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminStats } from '@/hooks/useAdminStats';
import { Card, CardContent } from '@/components/ui/card';
import {
  Activity, Wallet, Target, PiggyBank, CreditCard,
  Tag, CalendarDays, TrendingDown, Trophy, RefreshCcw, Loader2,
  LayoutGrid,
} from 'lucide-react';

const MetricCard = ({
  label, value, icon: Icon, color,
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
}) => (
  <Card>
    <CardContent className="p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground">{value.toLocaleString('pt-BR')}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </CardContent>
  </Card>
);

const metrics = [
  { key: 'total_transactions', label: 'Transações', icon: Activity, color: 'bg-blue-500/10 text-blue-500' },
  { key: 'total_accounts', label: 'Contas', icon: Wallet, color: 'bg-emerald-500/10 text-emerald-500' },
  { key: 'total_budgets', label: 'Orçamentos', icon: LayoutGrid, color: 'bg-amber-500/10 text-amber-500' },
  { key: 'total_goals', label: 'Metas', icon: Target, color: 'bg-violet-500/10 text-violet-500' },
  { key: 'total_reserves', label: 'Reservas', icon: PiggyBank, color: 'bg-pink-500/10 text-pink-500' },
  { key: 'total_cards', label: 'Cartões', icon: CreditCard, color: 'bg-cyan-500/10 text-cyan-500' },
  { key: 'total_categories', label: 'Categorias', icon: Tag, color: 'bg-orange-500/10 text-orange-500' },
  { key: 'total_events', label: 'Eventos', icon: CalendarDays, color: 'bg-indigo-500/10 text-indigo-500' },
  { key: 'total_debts', label: 'Dívidas', icon: TrendingDown, color: 'bg-red-500/10 text-red-500' },
  { key: 'total_habits', label: 'Hábitos', icon: Trophy, color: 'bg-yellow-500/10 text-yellow-500' },
  { key: 'total_subscriptions', label: 'Assinaturas', icon: RefreshCcw, color: 'bg-teal-500/10 text-teal-500' },
];

export default function AdminMetricsPage() {
  const { data, isLoading } = useAdminStats();

  return (
    <AdminLayout title="Métricas de Uso">
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Total de registros por feature em toda a plataforma
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {metrics.map(m => (
              <MetricCard
                key={m.key}
                label={m.label}
                value={data ? (data as any)[m.key] ?? 0 : 0}
                icon={m.icon}
                color={m.color}
              />
            ))}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

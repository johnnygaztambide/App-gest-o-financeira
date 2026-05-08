import React from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { useAdminStats } from '@/features/admin/hooks/useAdminStats';
import { EmptyState } from '@/shared/components/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Activity, Wallet, Target, PiggyBank, CreditCard,
  Tag, CalendarDays, TrendingDown, Trophy, RefreshCcw, Loader2,
  LayoutGrid, AlertTriangle,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { motion } from 'framer-motion';

const MetricCard = ({
  label, value, icon: Icon, color, delay = 0
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, duration: 0.3 }}
  >
    <Card className="border-none shadow-lg bg-card/50 backdrop-blur-sm group hover:shadow-xl transition-all duration-300">
      <CardContent className="p-6 flex items-center gap-5">
        <div className={`p-4 rounded-2xl ${color} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="h-6 w-6" />
        </div>
        <div className="space-y-0.5">
          <p className="text-3xl font-bold tracking-tight text-foreground">{value.toLocaleString('pt-BR')}</p>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">{label}</p>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

const metricsList = [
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
  const { data, isLoading, isError, refetch } = useAdminStats();
  const queryClient = useQueryClient();

  const isEmpty = data && 
    metricsList.every(m => (data as any)[m.key] === 0);

  const handleRetry = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-platform-metrics'] });
    refetch();
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {isError ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-semibold">Erro ao carregar métricas</h3>
              <p className="text-sm text-muted-foreground max-w-xs">Não foi possível carregar as métricas da plataforma. Tente novamente.</p>
            </div>
            <Button onClick={handleRetry} variant="outline" className="gap-2">
              <Activity className="w-4 h-4" /> Tentar novamente
            </Button>
          </div>
        ) : (
        <>
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-bold tracking-tight">Métricas da Plataforma</h2>
          <p className="text-muted-foreground">Distribuição total de registros por funcionalidade em todo o sistema.</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[400px]">
            <Loader2 className="h-10 w-10 animate-spin text-primary/50" />
          </div>
        ) : isEmpty ? (
          <EmptyState
            icon={Activity}
            title="Nenhuma métrica disponível"
            description="A plataforma ainda não possui dados para exibir."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {metricsList.map((m, idx) => (
              <MetricCard
                key={m.key}
                label={m.label}
                value={data ? (data as any)[m.key] ?? 0 : 0}
                icon={m.icon}
                color={m.color}
                delay={idx * 0.05}
              />
            ))}
          </div>
        )}
        </>
        )}
      </div>
    </AdminLayout>
  );
}

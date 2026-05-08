import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, AlertTriangle, Calendar, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { formatCurrency } from '@/lib/format';

function generateForecast(accounts: any[], allTransactions: any[], horizon: number, accountId: string | null) {
  const today = new Date();
  const filteredAccounts = accountId
    ? accounts.filter(a => a.id === accountId && !a.archived)
    : accounts.filter(a => !a.archived && a.include_in_total);

  let runningBalance = filteredAccounts.reduce((s, a) => s + Number(a.balance), 0);

  const days: { date: string; saldo: number; events: string[] }[] = [];

  for (let i = 0; i <= horizon; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const dateStr = d.toISOString().split('T')[0];
    const events: string[] = [];

    // Find transactions that fall on this date (unpaid future or recurring)
    const dayTxs = allTransactions.filter((t: any) => {
      if (t.paid) return false;
      const txDate = new Date(t.date + 'T00:00:00');
      return txDate.toISOString().split('T')[0] === dateStr;
    });

    dayTxs.forEach((t: any) => {
      const amount = Number(t.amount);
      if (t.type === 'income') {
        runningBalance += amount;
        events.push(`+${formatCurrency(amount)} ${t.description}`);
      } else {
        runningBalance -= amount;
        events.push(`-${formatCurrency(amount)} ${t.description}`);
      }
    });

    days.push({
      date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }),
      saldo: runningBalance,
      events,
    });
  }

  return days;
}

export default function CashFlowPage() {
  const { allTransactions, isLoading, isError: txError, refetch: txRefetch } = useTransactions();
  const { accounts, isError: accError, refetch: accRefetch } = useAccounts();
  const [horizon, setHorizon] = useState<'30' | '60' | '90'>('30');
  const [accountId, setAccountId] = useState<string>('all');

  const forecast = useMemo(() =>
    generateForecast(accounts, allTransactions, Number(horizon), accountId === 'all' ? null : accountId),
    [accounts, allTransactions, horizon, accountId]
  );

  const negativeDay = forecast.findIndex(d => d.saldo < 0);
  const minBalance = Math.min(...forecast.map(d => d.saldo));
  const maxBalance = Math.max(...forecast.map(d => d.saldo));

  // Show every N days on chart to avoid clutter
  const step = Number(horizon) > 30 ? 5 : 2;
  const chartData = forecast.filter((_, i) => i % step === 0 || i === forecast.length - 1);

  if (isLoading) return <div className="p-6 space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)}</div>;

  if (txError || accError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar o fluxo de caixa.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => { txRefetch(); accRefetch(); }} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-display">Fluxo de Caixa Projetado</h1>
          <p className="text-muted-foreground text-sm">Previsão do seu saldo baseada em lançamentos futuros</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger className="w-40 h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as contas</SelectItem>
              {accounts.filter(a => !a.archived).map(a => (
                <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex border rounded-lg overflow-hidden">
            {(['30', '60', '90'] as const).map(h => (
              <Button key={h} variant={horizon === h ? 'default' : 'ghost'} size="sm" className="rounded-none h-9 px-3" onClick={() => setHorizon(h)}>
                {h}d
              </Button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Alert */}
      {negativeDay >= 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-destructive text-sm">Alerta de saldo negativo</p>
                <p className="text-sm text-muted-foreground">
                  Projeção indica saldo negativo em <strong>{negativeDay} dia{negativeDay !== 1 ? 's' : ''}</strong>.
                  Saldo mínimo projetado: <strong className="text-destructive">{formatCurrency(minBalance)}</strong>
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card className="border-0 bg-muted/40 transition-shadow hover:shadow-md">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Saldo atual</p>
            <p className="text-xl font-bold text-primary">{formatCurrency(forecast[0]?.saldo ?? 0)}</p>
          </CardContent>
        </Card>
        <Card className={`border-0 transition-shadow hover:shadow-md ${minBalance < 0 ? 'bg-destructive/10' : 'bg-muted/40'}`}>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Saldo mínimo projetado</p>
            <p className={`text-xl font-bold ${minBalance < 0 ? 'text-destructive' : 'text-foreground'}`}>{formatCurrency(minBalance)}</p>
          </CardContent>
        </Card>
        <Card className="border-0 bg-muted/40 transition-shadow hover:shadow-md">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Saldo em {horizon} dias</p>
            <p className="text-xl font-bold">{formatCurrency(forecast[forecast.length - 1]?.saldo ?? 0)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> Projeção de Saldo — próximos {horizon} dias</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="cfGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickFormatter={v => formatCurrency(v).replace('R$', '').trim()} />
              <Tooltip formatter={(v: number) => [formatCurrency(v), 'Saldo']} />
              <ReferenceLine y={0} stroke="hsl(var(--destructive))" strokeDasharray="4 4" strokeWidth={1.5} />
              <Area type="monotone" dataKey="saldo" stroke="hsl(var(--primary))" fill="url(#cfGrad)" strokeWidth={2} dot={false} name="Saldo Projetado" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Events timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Próximos lançamentos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {forecast.filter(d => d.events.length > 0).slice(0, 30).map((d, i) => (
              <div key={i} className="flex items-start gap-3 py-2 border-b border-border/40 last:border-0">
                <span className="text-xs text-muted-foreground w-16 flex-shrink-0">{d.date}</span>
                <div className="flex-1 space-y-0.5">
                  {d.events.map((ev, j) => (
                    <p key={j} className={`text-xs ${ev.startsWith('+') ? 'text-emerald-500' : 'text-destructive'}`}>{ev}</p>
                  ))}
                </div>
                <span className={`text-xs font-semibold flex-shrink-0 ${d.saldo >= 0 ? 'text-foreground' : 'text-destructive'}`}>{formatCurrency(d.saldo)}</span>
              </div>
            ))}
            {forecast.every(d => d.events.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-6">Nenhum lançamento futuro encontrado. Adicione transações não pagas para visualizar a projeção.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

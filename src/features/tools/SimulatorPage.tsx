import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calculator, TrendingDown, DollarSign, Percent, Flame, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/format';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useToast } from '@/hooks/use-toast';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FireSimulatorTab } from './components/FireSimulatorTab';

type System = 'price' | 'sac';

interface InstallmentRow {
  month: number;
  payment: number;
  interest: number;
  amortization: number;
  balance: number;
}

function calculatePrice(principal: number, monthlyRate: number, months: number): InstallmentRow[] {
  if (monthlyRate === 0) {
    const payment = principal / months;
    return Array.from({ length: months }, (_, i) => ({
      month: i + 1, payment, interest: 0, amortization: payment, balance: principal - payment * (i + 1),
    }));
  }
  const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
  const rows: InstallmentRow[] = [];
  let balance = principal;
  for (let i = 0; i < months; i++) {
    const interest = balance * monthlyRate;
    const amortization = payment - interest;
    balance -= amortization;
    rows.push({ month: i + 1, payment, interest, amortization, balance: Math.max(0, balance) });
  }
  return rows;
}

function calculateSAC(principal: number, monthlyRate: number, months: number): InstallmentRow[] {
  const amortization = principal / months;
  const rows: InstallmentRow[] = [];
  let balance = principal;
  for (let i = 0; i < months; i++) {
    const interest = balance * monthlyRate;
    const payment = amortization + interest;
    balance -= amortization;
    rows.push({ month: i + 1, payment, interest, amortization, balance: Math.max(0, balance) });
  }
  return rows;
}

export default function SimulatorPage() {
  const { addTransaction, isLoading: txLoading, isError: txError, refetch: txRefetch } = useTransactions();
  const { accounts, isLoading: accLoading, isError: accError, refetch: accRefetch } = useAccounts();
  const { toast } = useToast();

  const isLoading = txLoading || accLoading;

  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [rateType, setRateType] = useState<'monthly' | 'annual'>('monthly');
  const [months, setMonths] = useState('');
  const [system, setSystem] = useState<System>('price');
  const [accountId, setAccountId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

  const rows = useMemo((): InstallmentRow[] => {
    const p = parseFloat(principal);
    const r = parseFloat(rate) / 100;
    const n = parseInt(months);
    if (!p || !r || !n || p <= 0 || r <= 0 || n <= 0) return [];
    const monthlyRate = rateType === 'annual' ? Math.pow(1 + r, 1 / 12) - 1 : r;
    return system === 'price' ? calculatePrice(p, monthlyRate, n) : calculateSAC(p, monthlyRate, n);
  }, [principal, rate, rateType, months, system]);

  const totalPayment = rows.reduce((s, r) => s + r.payment, 0);
  const totalInterest = rows.reduce((s, r) => s + r.interest, 0);
  const firstPayment = rows[0]?.payment ?? 0;

  const handleRegisterInstallments = async () => {
    if (!accountId || rows.length === 0) return;
    try {
      const groupId = crypto.randomUUID();
      for (let i = 0; i < rows.length; i++) {
        const d = new Date(startDate);
        d.setMonth(d.getMonth() + i);
        await addTransaction.mutateAsync({
          type: 'expense',
          description: `Parcela ${i + 1}/${rows.length} — Financiamento`,
          amount: rows[i].payment,
          date: d.toISOString().split('T')[0],
          account_id: accountId,
          paid: false,
          is_recurring: false,
          installment_group_id: groupId,
          current_installment: i + 1,
          total_installments: rows.length,
          tags: ['financiamento', 'simulador'],
        });
      }
      toast({ title: `${rows.length} parcelas registradas com sucesso!` });
    } catch (e: unknown) { toast({ title: 'Erro', description: getErrorMessage(e), variant: 'destructive' }); }
  };

  const chartData = rows.map(r => ({ mes: r.month, saldo: r.balance, juros: r.interest }));

  if (accError || txError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar o simulador.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => { accRefetch(); txRefetch(); }} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Calculator className="w-6 h-6 text-primary" /> Simuladores Financeiros
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Financiamento e Independência Financeira (FIRE)</p>
      </div>

      <Tabs defaultValue="financing">
        <TabsList className="mb-4">
          <TabsTrigger value="financing" className="flex items-center gap-1.5"><Calculator className="w-3.5 h-3.5" /> Financiamento</TabsTrigger>
          <TabsTrigger value="fire" className="flex items-center gap-1.5"><Flame className="w-3.5 h-3.5" /> Aposentadoria FIRE</TabsTrigger>
        </TabsList>

        <TabsContent value="fire">
          <FireSimulatorTab />
        </TabsContent>

        <TabsContent value="financing">

      {/* Inputs */}
      <div className="bg-card border border-border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <Label className="text-xs text-muted-foreground">Valor do Financiamento (R$)</Label>
          <Input value={principal} onChange={e => setPrincipal(e.target.value)} type="number" placeholder="Ex: 50000" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Taxa de Juros (%)</Label>
          <div className="flex gap-2 mt-1">
            <Input value={rate} onChange={e => setRate(e.target.value)} type="number" placeholder="Ex: 1.5" className="bg-secondary border-0 rounded-xl flex-1" />
            <Select value={rateType} onValueChange={(v: any) => setRateType(v)}>
              <SelectTrigger className="bg-secondary border-0 rounded-xl w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Mensal</SelectItem>
                <SelectItem value="annual">Anual</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Nº de Parcelas</Label>
          <Input value={months} onChange={e => setMonths(e.target.value)} type="number" placeholder="Ex: 36" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Sistema de Amortização</Label>
          <Select value={system} onValueChange={(v: any) => setSystem(v)}>
            <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="price">Price (parcela fixa)</SelectItem>
              <SelectItem value="sac">SAC (amortização constante)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {rows.length > 0 && (
        <>
          {/* Summary */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: `${system === 'price' ? '1ª Parcela' : '1ª Parcela'}`, value: formatCurrency(firstPayment), icon: DollarSign },
              { label: 'Total Pago', value: formatCurrency(totalPayment), icon: DollarSign },
              { label: 'Total de Juros', value: formatCurrency(totalInterest), icon: Percent },
              { label: 'Custo Efetivo', value: `${((totalInterest / parseFloat(principal)) * 100).toFixed(1)}%`, icon: TrendingDown },
            ].map(card => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="bg-card border border-border rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className="w-4 h-4 text-primary" />
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                  </div>
                  <p className="text-xl font-bold text-foreground">{card.value}</p>
                </div>
              );
            })}
          </motion.div>

          {/* Chart */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold text-foreground mb-4">Evolução da Dívida</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="mes" tick={{ fontSize: 11 }} label={{ value: 'Mês', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Area type="monotone" dataKey="saldo" name="Saldo Devedor" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.1)" />
                <Area type="monotone" dataKey="juros" name="Juros da Parcela" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive) / 0.05)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Table */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold text-foreground mb-4">Tabela de Amortização</h3>
            <ScrollArea className="h-72">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card">
                  <tr className="text-xs text-muted-foreground border-b border-border">
                    <th className="text-left pb-2">Mês</th>
                    <th className="text-right pb-2">Prestação</th>
                    <th className="text-right pb-2">Juros</th>
                    <th className="text-right pb-2">Amortização</th>
                    <th className="text-right pb-2">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={row.month} className="border-b border-border/50 hover:bg-secondary/50 transition-colors">
                      <td className="py-2 text-muted-foreground">{row.month}</td>
                      <td className="py-2 text-right font-medium">{formatCurrency(row.payment)}</td>
                      <td className="py-2 text-right text-expense">{formatCurrency(row.interest)}</td>
                      <td className="py-2 text-right text-income">{formatCurrency(row.amortization)}</td>
                      <td className="py-2 text-right">{formatCurrency(row.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>

            <div className="mt-4 pt-4 border-t border-border space-y-3">
              <p className="text-xs font-medium text-muted-foreground">Registrar parcelas como transações</p>
              <div className="flex gap-3">
                <Select value={accountId} onValueChange={setAccountId}>
                  <SelectTrigger className="bg-secondary border-0 rounded-xl flex-1"><SelectValue placeholder="Conta" /></SelectTrigger>
                  <SelectContent>{accounts.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
                </Select>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-secondary border-0 rounded-xl w-40" />
              </div>
              <Button onClick={handleRegisterInstallments} disabled={!accountId} className="w-full rounded-xl">
                Registrar {rows.length} parcelas
              </Button>
            </div>
          </div>
        </>
      )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, TrendingDown, Minus, AlertTriangle, RefreshCw } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { formatCurrency } from '@/lib/format';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

type PeriodType = 'month' | 'quarter' | 'year';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function getYears() {
  const y = new Date().getFullYear();
  return [y, y - 1, y - 2];
}

function filterByPeriod(transactions: any[], type: PeriodType, year: number, value: number) {
  return transactions.filter(t => {
    const d = new Date(t.date);
    if (d.getFullYear() !== year) return false;
    if (type === 'month') return d.getMonth() === value;
    if (type === 'quarter') {
      const q = Math.floor(d.getMonth() / 3);
      return q === value;
    }
    return true;
  });
}

function summarize(transactions: any[]) {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const balance = income - expense;

  const byCategory: Record<string, { name: string; icon: string; amount: number }> = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const cat = t.category;
    const key = cat?.id ?? 'sem-categoria';
    if (!byCategory[key]) byCategory[key] = { name: cat?.name ?? 'Sem categoria', icon: cat?.icon ?? '📦', amount: 0 };
    byCategory[key].amount += Number(t.amount);
  });

  return { income, expense, balance, byCategory: Object.values(byCategory).sort((a, b) => b.amount - a.amount) };
}

function Delta({ a, b }: { a: number; b: number }) {
  if (a === 0 && b === 0) return <span className="text-xs text-muted-foreground">—</span>;
  const pct = b === 0 ? 100 : ((a - b) / Math.abs(b)) * 100;
  const up = pct > 0;
  const Icon = pct === 0 ? Minus : up ? TrendingUp : TrendingDown;
  const color = pct === 0 ? 'text-muted-foreground' : up ? 'text-income' : 'text-expense';
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${color}`}>
      <Icon className="w-3 h-3" /> {up ? '+' : ''}{pct.toFixed(1)}%
    </span>
  );
}

export default function ComparisonPage() {
  const { allTransactions, isLoading, isError, refetch } = useTransactions();
  const now = new Date();

  const [typeA, setTypeA] = useState<PeriodType>('month');
  const [yearA, setYearA] = useState(now.getFullYear());
  const [valueA, setValueA] = useState(now.getMonth());

  const [typeB, setTypeB] = useState<PeriodType>('month');
  const [yearB, setYearB] = useState(now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear());
  const [valueB, setValueB] = useState(now.getMonth() === 0 ? 11 : now.getMonth() - 1);

  const txA = useMemo(() => filterByPeriod(allTransactions, typeA, yearA, valueA), [allTransactions, typeA, yearA, valueA]);
  const txB = useMemo(() => filterByPeriod(allTransactions, typeB, yearB, valueB), [allTransactions, typeB, yearB, valueB]);

  const sumA = useMemo(() => summarize(txA), [txA]);
  const sumB = useMemo(() => summarize(txB), [txB]);

  const allCats = useMemo(() => {
    const names = new Set([...sumA.byCategory.map(c => c.name), ...sumB.byCategory.map(c => c.name)]);
    return Array.from(names).map(name => {
      const a = sumA.byCategory.find(c => c.name === name)?.amount ?? 0;
      const b = sumB.byCategory.find(c => c.name === name)?.amount ?? 0;
      return { name, a, b };
    }).sort((x, y) => (y.a + y.b) - (x.a + x.b)).slice(0, 10);
  }, [sumA, sumB]);

  const periodLabel = (type: PeriodType, value: number, year: number) => {
    if (type === 'month') return `${MONTHS[value]}/${year}`;
    if (type === 'quarter') return `T${value + 1}/${year}`;
    return `${year}`;
  };

  const labelA = periodLabel(typeA, valueA, yearA);
  const labelB = periodLabel(typeB, valueB, yearB);

  if (isLoading) return <div className="space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>;

  if (isError) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            Ops, algo deu errado ao carregar as comparações.
          </h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Não foi possível buscar seus dados. Verifique sua conexão e tente novamente.
          </p>
          <Button onClick={() => refetch()} variant="outline" className="rounded-xl gap-2">
            <RefreshCw className="w-4 h-4" /> Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  const PeriodSelector = ({ type, setType, year, setYear, value, setValue, label }: any) => (
    <div className="bg-card border border-border rounded-2xl p-4 transition-shadow hover:shadow-md flex flex-col gap-3">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
      <Select value={type} onValueChange={setType}>
        <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="month">Mês</SelectItem>
          <SelectItem value="quarter">Trimestre</SelectItem>
          <SelectItem value="year">Ano</SelectItem>
        </SelectContent>
      </Select>
      {type === 'month' && (
        <Select value={String(value)} onValueChange={v => setValue(parseInt(v))}>
          <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>{MONTHS.map((m, i) => <SelectItem key={i} value={String(i)}>{m}</SelectItem>)}</SelectContent>
        </Select>
      )}
      {type === 'quarter' && (
        <Select value={String(value)} onValueChange={v => setValue(parseInt(v))}>
          <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>{['T1 (Jan-Mar)', 'T2 (Abr-Jun)', 'T3 (Jul-Set)', 'T4 (Out-Dez)'].map((q, i) => <SelectItem key={i} value={String(i)}>{q}</SelectItem>)}</SelectContent>
        </Select>
      )}
      <Select value={String(year)} onValueChange={v => setYear(parseInt(v))}>
        <SelectTrigger className="bg-secondary border-0 rounded-xl"><SelectValue /></SelectTrigger>
        <SelectContent>{getYears().map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );

  const MetricCard = ({ title, a, b }: { title: string; a: number; b: number }) => (
    <div className="bg-card border border-border rounded-2xl p-4 transition-shadow hover:shadow-md">
      <p className="text-xs text-muted-foreground mb-2">{title}</p>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-muted-foreground mb-0.5">{labelA}</p>
          <p className="text-lg font-bold text-foreground">{formatCurrency(a)}</p>
        </div>
        <Delta a={a} b={b} />
        <div className="text-right">
          <p className="text-xs text-muted-foreground mb-0.5">{labelB}</p>
          <p className="text-lg font-bold text-foreground">{formatCurrency(b)}</p>
        </div>
      </div>
    </div>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary" /> Comparativo de Períodos
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Compare dois períodos lado a lado</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <PeriodSelector label="Período A" type={typeA} setType={setTypeA} year={yearA} setYear={setYearA} value={valueA} setValue={setValueA} />
        <PeriodSelector label="Período B" type={typeB} setType={setTypeB} year={yearB} setYear={setYearB} value={valueB} setValue={setValueB} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard title="Receita" a={sumA.income} b={sumB.income} />
        <MetricCard title="Despesa" a={sumA.expense} b={sumB.expense} />
        <MetricCard title="Saldo" a={sumA.balance} b={sumB.balance} />
      </div>

      {allCats.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-2xl p-5">
          <h3 className="font-semibold text-foreground mb-4">Gastos por Categoria</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={allCats} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend />
              <Bar dataKey="a" name={labelA} fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="b" name={labelB} fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>

          <div className="mt-4 space-y-2">
            {allCats.map(cat => (
              <div key={cat.name} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                <span className="text-sm text-foreground flex-1 truncate">{cat.name}</span>
                <span className="text-sm font-medium w-24 text-right">{formatCurrency(cat.a)}</span>
                <span className="text-sm font-medium w-24 text-right text-muted-foreground">{formatCurrency(cat.b)}</span>
                <div className="w-16 flex justify-end"><Delta a={cat.a} b={cat.b} /></div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

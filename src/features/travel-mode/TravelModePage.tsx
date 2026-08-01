import { getErrorMessage } from '@/lib/network-error';
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane, Plus, Trash2, DollarSign, RefreshCw,
  TrendingUp, TrendingDown, Globe, AlertTriangle,
  Wallet, ArrowRight, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useExchangeRate, convertToBRL, convertFromBRL } from '@/hooks/useExchangeRate';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCategories } from '@/shared/hooks/useCategories';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/format';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';

// ━━━ Types ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface TravelExpense {
  id: string;
  description: string;
  amountForeign: number;
  currency: string;
  amountBRL: number;
  category: string;
  date: string;
}

// ━━━ Converter Widget ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function CurrencyConverter() {
  const { data: rates = [], isLoading, isError, refetch } = useExchangeRate();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [direction, setDirection] = useState<'to-brl' | 'from-brl'>('to-brl');

  const rate = rates.find(r => r.code === currency);
  const numAmount = parseFloat(amount) || 0;
  const result = rate
    ? direction === 'to-brl'
      ? convertToBRL(numAmount, rate)
      : convertFromBRL(numAmount, rate)
    : 0;

  return (
    <Card className="border border-border  bg-card/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Globe className="w-5 h-5 text-primary" /> Conversor de Moedas
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Taxas em tempo real via AwesomeAPI
          {rate && (
            <span className="ml-2 text-primary font-medium">
              1 {currency} = {formatCurrency(rate.bid)}
            </span>
          )}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 text-destructive text-sm">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            Sem conexão com a API de câmbio. Verifique sua internet.
            <Button size="sm" variant="ghost" onClick={() => refetch()} className="ml-auto h-7">
              <RefreshCw className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs text-muted-foreground">
              {direction === 'to-brl' ? 'Valor em moeda estrangeira' : 'Valor em BRL'}
            </Label>
            <Input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0,00"
              className="mt-1 bg-secondary border-0 rounded-xl h-11 text-lg font-semibold"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Moeda</Label>
            {isLoading ? (
              <Skeleton className="h-11 mt-1 rounded-xl" />
            ) : (
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {rates.map(r => (
                    <SelectItem key={r.code} value={r.code}>
                      {r.code} — {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={direction === 'to-brl' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDirection('to-brl')}
            className="rounded-xl flex-1 gap-1"
          >
            {currency} → BRL
          </Button>
          <Button
            variant={direction === 'from-brl' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDirection('from-brl')}
            className="rounded-xl flex-1 gap-1"
          >
            BRL → {currency}
          </Button>
        </div>

        {numAmount > 0 && rate && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-2xl bg-primary/10 border border-primary/20 text-center"
          >
            <p className="text-xs text-muted-foreground mb-1">Resultado</p>
            <p className="text-3xl font-bold text-primary">
              {direction === 'to-brl'
                ? formatCurrency(result)
                : `${result.toFixed(2)} ${currency}`}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Taxa: 1 {currency} = {formatCurrency(rate.bid)} · Variação: {' '}
              <span className={rate.pctChange >= 0 ? 'text-income' : 'text-expense'}>
                {rate.pctChange >= 0 ? '+' : ''}{rate.pctChange.toFixed(2)}%
              </span>
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

// ━━━ Rates Table ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function RatesTable() {
  const { data: rates = [], isLoading, dataUpdatedAt } = useExchangeRate();

  return (
    <Card className="border border-border  bg-card/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Cotações do Dia</CardTitle>
          {dataUpdatedAt > 0 && (
            <span className="text-xs text-muted-foreground">
              Atualizado: {new Date(dataUpdatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {rates.map(rate => (
              <div
                key={rate.code}
                className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-primary">{rate.code}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{rate.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Mín: {formatCurrency(rate.low)} · Máx: {formatCurrency(rate.high)}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-bold text-sm">{formatCurrency(rate.bid)}</p>
                  <div className={`flex items-center gap-0.5 text-xs justify-end ${rate.pctChange >= 0 ? 'text-income' : 'text-expense'}`}>
                    {rate.pctChange >= 0
                      ? <TrendingUp className="w-3 h-3" />
                      : <TrendingDown className="w-3 h-3" />}
                    {Math.abs(rate.pctChange).toFixed(2)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ━━━ Travel Expenses ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function TravelExpenses() {
  const { data: rates = [], isLoading: ratesLoading } = useExchangeRate();
  const { addTransaction } = useTransactions();
  const { accounts } = useAccounts();
  const { categories } = useCategories();
  const { toast } = useToast();

  const [expenses, setExpenses] = useState<TravelExpense[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [budget, setBudget] = useState('');
  const [form, setForm] = useState({
    description: '',
    amountForeign: '',
    category: '',
    date: new Date().toISOString().split('T')[0],
  });
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [importing, setImporting] = useState(false);

  const rate = rates.find(r => r.code === currency);

  const totalBRL = useMemo(
    () => expenses.reduce((s, e) => s + e.amountBRL, 0),
    [expenses]
  );
  const budgetNum = parseFloat(budget) || 0;
  const budgetPct = budgetNum > 0 ? Math.min((totalBRL / budgetNum) * 100, 100) : 0;

  const addExpense = () => {
    if (!form.description || !form.amountForeign || !rate) return;
    const amountForeign = parseFloat(form.amountForeign);
    const amountBRL = convertToBRL(amountForeign, rate);
    setExpenses(prev => [...prev, {
      id: crypto.randomUUID(),
      description: form.description,
      amountForeign,
      currency,
      amountBRL,
      category: form.category,
      date: form.date,
    }]);
    setForm(f => ({ ...f, description: '', amountForeign: '' }));
    setShowForm(false);
  };

  const removeExpense = (id: string) => setExpenses(prev => prev.filter(e => e.id !== id));

  const importToTransactions = async () => {
    if (!accountId || expenses.length === 0) return;
    setImporting(true);
    try {
      for (const exp of expenses) {
        const cat = categories.find(c => c.name.toLowerCase() === exp.category.toLowerCase());
        await addTransaction.mutateAsync({
          type: 'expense',
          description: `✈️ ${exp.description} (${exp.amountForeign.toFixed(2)} ${exp.currency})`,
          amount: exp.amountBRL,
          date: exp.date,
          account_id: accountId,
          category_id: cat?.id ?? null,
          paid: true,
          is_recurring: false,
          tags: ['viagem', exp.currency.toLowerCase()],
        });
      }
      toast({ title: `${expenses.length} gastos importados para transações!` });
      setExpenses([]);
    } catch (e: unknown) {
      toast({ title: 'Erro ao importar', description: getErrorMessage(e), variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Config bar */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <Label className="text-xs text-muted-foreground">Moeda da viagem</Label>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl h-9 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {rates.map(r => (
                <SelectItem key={r.code} value={r.code}>{r.code}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Orçamento total (BRL)</Label>
          <Input
            type="number"
            value={budget}
            onChange={e => setBudget(e.target.value)}
            placeholder="Ex: 5000"
            className="mt-1 bg-secondary border-0 rounded-xl h-9 w-36"
          />
        </div>
        <Button onClick={() => setShowForm(v => !v)} size="sm" className="rounded-xl gap-1 ml-auto">
          <Plus className="w-4 h-4" /> Adicionar gasto
        </Button>
      </div>

      {/* Budget progress */}
      {budgetNum > 0 && (
        <div className="p-4 rounded-2xl bg-card border border-border space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Orçamento utilizado</span>
            <span className={`font-bold ${budgetPct >= 90 ? 'text-expense' : budgetPct >= 70 ? 'text-amber-500' : 'text-income'}`}>
              {formatCurrency(totalBRL)} / {formatCurrency(budgetNum)}
            </span>
          </div>
          <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full transition-colors ${budgetPct >= 90 ? 'bg-expense' : budgetPct >= 70 ? 'bg-amber-500' : 'bg-income'}`}
              initial={{ width: 0 }}
              animate={{ width: `${budgetPct}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Restam {formatCurrency(Math.max(0, budgetNum - totalBRL))}
          </p>
        </div>
      )}

      {/* Add form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Descrição</Label>
                  <Input
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Ex: Jantar no restaurante"
                    className="mt-1 bg-secondary border-0 rounded-xl h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">
                    Valor em {currency}
                    {rate && form.amountForeign && (
                      <span className="ml-2 text-primary">
                        = {formatCurrency(convertToBRL(parseFloat(form.amountForeign) || 0, rate))}
                      </span>
                    )}
                  </Label>
                  <Input
                    type="number"
                    value={form.amountForeign}
                    onChange={e => setForm(f => ({ ...f, amountForeign: e.target.value }))}
                    placeholder="0.00"
                    className="mt-1 bg-secondary border-0 rounded-xl h-9"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Categoria</Label>
                  <Input
                    value={form.category}
                    onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    placeholder="Ex: Alimentação"
                    className="mt-1 bg-secondary border-0 rounded-xl h-9"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Data</Label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="mt-1 bg-secondary border-0 rounded-xl h-9"
                  />
                </div>
              </div>
              <Button
                onClick={addExpense}
                disabled={!form.description || !form.amountForeign || !rate}
                className="w-full rounded-xl"
              >
                Adicionar
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expenses list */}
      {expenses.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Plane className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum gasto registrado ainda</p>
          <p className="text-xs mt-1">Adicione gastos em moeda estrangeira e veja o valor em BRL</p>
        </div>
      ) : (
        <div className="space-y-2">
          {expenses.map(exp => (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-muted/40"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{exp.description}</p>
                <p className="text-xs text-muted-foreground">
                  {exp.date} · {exp.category || 'Sem categoria'}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-bold text-expense">{formatCurrency(exp.amountBRL)}</p>
                <p className="text-xs text-muted-foreground">
                  {exp.amountForeign.toFixed(2)} {exp.currency}
                </p>
              </div>
              <button
                onClick={() => removeExpense(exp.id)}
                className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}

          {/* Total + import */}
          <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
            <div className="flex items-center justify-between mb-3">
              <span className="font-semibold text-sm">Total da viagem</span>
              <span className="text-xl font-bold text-primary">{formatCurrency(totalBRL)}</span>
            </div>
            <div className="flex gap-2">
              <Select value={accountId} onValueChange={setAccountId}>
                <SelectTrigger className="bg-background/60 border-0 rounded-xl h-9 flex-1">
                  <SelectValue placeholder="Conta destino" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map(a => (
                    <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={importToTransactions}
                disabled={!accountId || importing}
                className="rounded-xl gap-1 flex-shrink-0"
              >
                {importing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Importar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ━━━ Main Page ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export default function TravelModePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Plane className="w-6 h-6 text-primary" /> Modo Viagem
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Cotações em tempo real e controle de gastos em moeda estrangeira
        </p>
      </div>

      <Tabs defaultValue="converter">
        <TabsList className="mb-4">
          <TabsTrigger value="converter" className="gap-1.5">
            <Globe className="w-3.5 h-3.5" /> Conversor
          </TabsTrigger>
          <TabsTrigger value="expenses" className="gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Gastos da Viagem
          </TabsTrigger>
          <TabsTrigger value="rates" className="gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" /> Cotações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="converter">
          <CurrencyConverter />
        </TabsContent>

        <TabsContent value="expenses">
          <TravelExpenses />
        </TabsContent>

        <TabsContent value="rates">
          <RatesTable />
        </TabsContent>
      </Tabs>
    </div>
  );
}



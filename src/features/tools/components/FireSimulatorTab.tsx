import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Flame, TrendingUp, Target, DollarSign, Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { formatCurrency } from '@/lib/format';

export function FireSimulatorTab() {
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [monthlyExpense, setMonthlyExpense] = useState('');
  const [currentWealth, setCurrentWealth] = useState('');
  const [annualReturn, setAnnualReturn] = useState('10');
  const [annualInflation, setAnnualInflation] = useState('4');
  const [savingsRate, setSavingsRate] = useState('30');
  const [useCustomWithdrawal, setUseCustomWithdrawal] = useState(false);
  const [withdrawalRate, setWithdrawalRate] = useState('4');

  const result = useMemo(() => {
    const income = parseFloat(monthlyIncome) || 0;
    const expense = parseFloat(monthlyExpense) || 0;
    const wealth = parseFloat(currentWealth) || 0;
    const returnRate = (parseFloat(annualReturn) || 0) / 100;
    const inflation = (parseFloat(annualInflation) || 0) / 100;
    const savings = (parseFloat(savingsRate) || 0) / 100;
    const withdrawal = (parseFloat(withdrawalRate) || 4) / 100;

    if (!income || !expense) return null;

    const monthlySavings = income * savings;
    const realReturn = (1 + returnRate) / (1 + inflation) - 1;
    const monthlyRealReturn = Math.pow(1 + realReturn, 1 / 12) - 1;

    const fireNumber = expense * 12 / (useCustomWithdrawal ? withdrawal : 0.04);

    const projections: { year: number; wealth: number; fire: number }[] = [];
    let currentW = wealth;
    let yearsToFire = 0;
    let fireReached = false;

    for (let year = 1; year <= 50; year++) {
      for (let month = 0; month < 12; month++) {
        currentW = currentW * (1 + monthlyRealReturn) + monthlySavings;
      }
      projections.push({ year, wealth: Math.round(currentW), fire: Math.round(fireNumber) });
      if (!fireReached && currentW >= fireNumber) {
        yearsToFire = year;
        fireReached = true;
      }
    }

    const wealth10 = projections[9]?.wealth ?? 0;
    const wealth20 = projections[19]?.wealth ?? 0;
    const wealth30 = projections[29]?.wealth ?? 0;

    return { fireNumber, yearsToFire: fireReached ? yearsToFire : null, monthlySavings, projections, wealth10, wealth20, wealth30 };
  }, [monthlyIncome, monthlyExpense, currentWealth, annualReturn, annualInflation, savingsRate, useCustomWithdrawal, withdrawalRate]);

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <Label className="text-xs text-muted-foreground">Renda Mensal Líquida (R$)</Label>
          <Input value={monthlyIncome} onChange={e => setMonthlyIncome(e.target.value)} type="number" placeholder="Ex: 8000" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Despesas Mensais (R$)</Label>
          <Input value={monthlyExpense} onChange={e => setMonthlyExpense(e.target.value)} type="number" placeholder="Ex: 5000" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Patrimônio Atual (R$)</Label>
          <Input value={currentWealth} onChange={e => setCurrentWealth(e.target.value)} type="number" placeholder="Ex: 50000" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Taxa de Retorno (% a.a.)</Label>
          <Input value={annualReturn} onChange={e => setAnnualReturn(e.target.value)} type="number" placeholder="10" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Inflação Esperada (% a.a.)</Label>
          <Input value={annualInflation} onChange={e => setAnnualInflation(e.target.value)} type="number" placeholder="4" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">% da Renda que Poupa</Label>
          <Input value={savingsRate} onChange={e => setSavingsRate(e.target.value)} type="number" placeholder="30" className="mt-1 bg-secondary border-0 rounded-xl" />
        </div>
        <div className="flex items-center gap-3 col-span-full">
          <Switch checked={useCustomWithdrawal} onCheckedChange={setUseCustomWithdrawal} />
          <Label className="text-sm">Taxa de retirada customizada (padrão: regra dos 4%)</Label>
          {useCustomWithdrawal && (
            <Input value={withdrawalRate} onChange={e => setWithdrawalRate(e.target.value)} type="number" placeholder="4%" className="w-24 bg-secondary border-0 rounded-xl" />
          )}
        </div>
      </div>

      {result && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Número FIRE', value: formatCurrency(result.fireNumber), icon: Target, color: 'text-primary' },
              { label: 'Anos até FIRE', value: result.yearsToFire ? `${result.yearsToFire} anos` : 'Inatingível', icon: Flame, color: result.yearsToFire ? 'text-income' : 'text-destructive' },
              { label: 'Poupança/mês', value: formatCurrency(result.monthlySavings), icon: DollarSign, color: 'text-primary' },
              { label: 'Em 10 anos', value: formatCurrency(result.wealth10), icon: TrendingUp, color: 'text-primary' },
            ].map(card => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="bg-card border border-border rounded-2xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className={`w-4 h-4 ${card.color}`} />
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                  </div>
                  <p className={`text-lg font-bold ${card.color}`}>{card.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Patrimônio em 10 anos', value: result.wealth10 },
              { label: 'Patrimônio em 20 anos', value: result.wealth20 },
              { label: 'Patrimônio em 30 anos', value: result.wealth30 },
            ].map(item => (
              <div key={item.label} className="bg-secondary rounded-2xl p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">{item.label}</p>
                <p className="font-bold text-sm">{formatCurrency(item.value)}</p>
              </div>
            ))}
          </div>

          <div className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> Projeção do Patrimônio
            </h3>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={result.projections.filter((_, i) => i % 2 === 0 || result.projections[i].wealth >= result.fireNumber)}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} label={{ value: 'Anos', position: 'insideBottom', offset: -2, fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000000).toFixed(1)}M`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} labelFormatter={l => `Ano ${l}`} />
                <ReferenceLine y={result.fireNumber} stroke="hsl(var(--primary))" strokeDasharray="6 3" label={{ value: 'FIRE', fill: 'hsl(var(--primary))', fontSize: 11 }} />
                <Line type="monotone" dataKey="wealth" name="Patrimônio" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 flex items-start gap-3">
            <Info className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              Cálculo baseado em retorno real (ajustado pela inflação). A regra dos 4% indica que você pode retirar 4% do patrimônio por ano indefinidamente. Valores são estimativas — o retorno real pode variar.
            </p>
          </div>
        </motion.div>
      )}

      {!result && (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 text-3xl">🔥</div>
          <h3 className="font-semibold text-foreground mb-1">Calcule sua Independência Financeira</h3>
          <p className="text-sm text-muted-foreground">Preencha os campos acima para ver sua projeção FIRE</p>
        </div>
      )}
    </div>
  );
}

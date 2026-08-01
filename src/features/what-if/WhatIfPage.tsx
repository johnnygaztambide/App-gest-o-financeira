import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Plus, Trash2, TrendingUp, TrendingDown,
  DollarSign, Car, Home, Briefcase, PiggyBank, CreditCard,
  ChevronDown, ChevronUp, BarChart3, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatCurrency } from '@/lib/format';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';

// ─── Types ───────────────────────────────────────────────────────────────────

type EventType = 'expense_increase' | 'expense_decrease' | 'income_increase' | 'income_decrease' | 'one_time_expense' | 'one_time_income' | 'new_debt' | 'new_investment';
type HorizonMonths = 12 | 24 | 36 | 60;

interface ScenarioEvent {
  id: string;
  type: EventType;
  label: string;
  amount: number;
  startMonth: number; // 1-based
  durationMonths: number; // 0 = one-time
}

interface Scenario {
  id: string;
  name: string;
  color: string;
  events: ScenarioEvent[];
}

// ─── Constants ───────────────────────────────────────────────────────────────

const EVENT_TYPES: { value: EventType; label: string; icon: React.ElementType; sign: number }[] = [
  { value: 'expense_increase', label: 'Aumento de despesa', icon: TrendingUp, sign: -1 },
  { value: 'expense_decrease', label: 'Redução de despesa', icon: TrendingDown, sign: 1 },
  { value: 'income_increase', label: 'Aumento de renda', icon: TrendingUp, sign: 1 },
  { value: 'income_decrease', label: 'Redução de renda', icon: TrendingDown, sign: -1 },
  { value: 'one_time_expense', label: 'Gasto único', icon: CreditCard, sign: -1 },
  { value: 'one_time_income', label: 'Receita única', icon: DollarSign, sign: 1 },
  { value: 'new_debt', label: 'Nova dívida (parcela mensal)', icon: Car, sign: -1 },
  { value: 'new_investment', label: 'Novo investimento mensal', icon: PiggyBank, sign: -1 },
];

const SCENARIO_COLORS = ['#00FF7F', '#3B82F6', '#F59E0B', '#EC4899', '#8B5CF6'];

const QUICK_TEMPLATES: { label: string; icon: React.ElementType; events: Omit<ScenarioEvent, 'id'>[] }[] = [
  {
    label: 'Comprar um carro',
    icon: Car,
    events: [
      { type: 'new_debt', label: 'Parcela do carro', amount: 1200, startMonth: 1, durationMonths: 60 },
      { type: 'expense_increase', label: 'Seguro + combustível', amount: 400, startMonth: 1, durationMonths: 60 },
    ],
  },
  {
    label: 'Perder 20% da renda',
    icon: TrendingDown,
    events: [
      { type: 'income_decrease', label: 'Redução de renda', amount: 1500, startMonth: 1, durationMonths: 6 },
    ],
  },
  {
    label: 'Investir R$500/mês',
    icon: PiggyBank,
    events: [
      { type: 'new_investment', label: 'Aporte mensal', amount: 500, startMonth: 1, durationMonths: 60 },
    ],
  },
  {
    label: 'Comprar imóvel',
    icon: Home,
    events: [
      { type: 'new_debt', label: 'Parcela do financiamento', amount: 2500, startMonth: 1, durationMonths: 360 },
      { type: 'expense_decrease', label: 'Fim do aluguel', amount: 1800, startMonth: 1, durationMonths: 360 },
    ],
  },
  {
    label: 'Novo emprego',
    icon: Briefcase,
    events: [
      { type: 'income_increase', label: 'Aumento salarial', amount: 2000, startMonth: 1, durationMonths: 60 },
    ],
  },
];

// ─── Projection Engine ───────────────────────────────────────────────────────

function projectScenario(
  baseMonthlyBalance: number,
  events: ScenarioEvent[],
  horizonMonths: HorizonMonths,
): { month: number; label: string; balance: number; delta: number }[] {
  const result = [];
  let cumulative = 0;

  for (let m = 1; m <= horizonMonths; m++) {
    let delta = baseMonthlyBalance;

    for (const ev of events) {
      const isOneTime = ev.durationMonths === 0;
      const inRange = isOneTime
        ? m === ev.startMonth
        : m >= ev.startMonth && m < ev.startMonth + ev.durationMonths;

      if (!inRange) continue;

      const sign = EVENT_TYPES.find(t => t.value === ev.type)?.sign ?? 0;
      delta += sign * ev.amount;
    }

    cumulative += delta;
    result.push({
      month: m,
      label: `M${m}`,
      balance: Math.round(cumulative),
      delta: Math.round(delta),
    });
  }

  return result;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function WhatIfPage() {
  const { allTransactions } = useTransactions();

  // Calcular saldo médio mensal dos últimos 3 meses
  const baseMonthlyBalance = useMemo(() => {
    const now = new Date();
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const recent = allTransactions.filter(t => new Date(t.date) >= threeMonthsAgo);
    const income = recent.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
    const expense = recent.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
    return Math.round((income - expense) / 3);
  }, [allTransactions]);

  const [horizon, setHorizon] = useState<HorizonMonths>(12);
  const [scenarios, setScenarios] = useState<Scenario[]>([
    { id: 'base', name: 'Cenário Base', color: SCENARIO_COLORS[0], events: [] },
  ]);
  const [activeScenario, setActiveScenario] = useState('base');
  const [showEventForm, setShowEventForm] = useState(false);
  const [newEvent, setNewEvent] = useState<Omit<ScenarioEvent, 'id'>>({
    type: 'expense_increase',
    label: '',
    amount: 0,
    startMonth: 1,
    durationMonths: 12,
  });

  const currentScenario = scenarios.find(s => s.id === activeScenario)!;

  // Projeções para todos os cenários
  const projections = useMemo(() =>
    scenarios.map(s => ({
      id: s.id,
      name: s.name,
      color: s.color,
      data: projectScenario(baseMonthlyBalance, s.events, horizon),
    })),
    [scenarios, baseMonthlyBalance, horizon]
  );

  // Merge data for chart (all scenarios on same x-axis)
  const chartData = useMemo(() => {
    const months = projections[0]?.data ?? [];
    return months.map((m, i) => {
      const point: Record<string, any> = { label: m.label, month: m.month };
      projections.forEach(p => {
        point[p.id] = p.data[i]?.balance ?? 0;
      });
      return point;
    });
  }, [projections]);

  const addScenario = () => {
    if (scenarios.length >= 5) return;
    const id = crypto.randomUUID();
    setScenarios(prev => [...prev, {
      id,
      name: `Cenário ${prev.length + 1}`,
      color: SCENARIO_COLORS[prev.length % SCENARIO_COLORS.length],
      events: [],
    }]);
    setActiveScenario(id);
  };

  const removeScenario = (id: string) => {
    if (id === 'base') return;
    setScenarios(prev => prev.filter(s => s.id !== id));
    setActiveScenario('base');
  };

  const addEvent = () => {
    if (!newEvent.label || newEvent.amount <= 0) return;
    setScenarios(prev => prev.map(s =>
      s.id === activeScenario
        ? { ...s, events: [...s.events, { ...newEvent, id: crypto.randomUUID() }] }
        : s
    ));
    setNewEvent({ type: 'expense_increase', label: '', amount: 0, startMonth: 1, durationMonths: 12 });
    setShowEventForm(false);
  };

  const removeEvent = (eventId: string) => {
    setScenarios(prev => prev.map(s =>
      s.id === activeScenario
        ? { ...s, events: s.events.filter(e => e.id !== eventId) }
        : s
    ));
  };

  const applyTemplate = (template: typeof QUICK_TEMPLATES[0]) => {
    const events = template.events.map(e => ({ ...e, id: crypto.randomUUID() }));
    setScenarios(prev => prev.map(s =>
      s.id === activeScenario
        ? { ...s, name: template.label, events: [...s.events, ...events] }
        : s
    ));
  };

  const finalBalance = projections.find(p => p.id === activeScenario)?.data.at(-1)?.balance ?? 0;
  const baseProjection = projections.find(p => p.id === 'base');
  const baseFinal = baseProjection?.data.at(-1)?.balance ?? 0;
  const diff = finalBalance - baseFinal;

  return (
    <div className="space-y-6 p-1">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" /> Análise "E Se..."
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Simule decisões financeiras e veja o impacto no seu futuro
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs text-muted-foreground">Horizonte:</Label>
          <Select value={String(horizon)} onValueChange={v => setHorizon(Number(v) as HorizonMonths)}>
            <SelectTrigger className="w-28 bg-secondary border-0 rounded-xl h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="12">12 meses</SelectItem>
              <SelectItem value="24">24 meses</SelectItem>
              <SelectItem value="36">36 meses</SelectItem>
              <SelectItem value="60">60 meses</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Base info */}
      <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
        <div className="p-3 rounded-xl bg-primary/10">
          <BarChart3 className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Saldo médio mensal (base dos últimos 3 meses)</p>
          <p className={`text-xl font-bold ${baseMonthlyBalance >= 0 ? 'text-income' : 'text-expense'}`}>
            {formatCurrency(baseMonthlyBalance)}/mês
          </p>
        </div>
        {baseMonthlyBalance === 0 && (
          <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-2 rounded-xl">
            <AlertTriangle className="w-3.5 h-3.5" />
            Sem transações recentes — adicione transações para projeções mais precisas
          </div>
        )}
      </div>

      {/* Scenario tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {scenarios.map(s => (
          <button
            key={s.id}
            onClick={() => setActiveScenario(s.id)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
              activeScenario === s.id
                ? 'bg-card border-2 '
                : 'bg-muted/40 border border-transparent hover:bg-muted/70'
            }`}
            style={activeScenario === s.id ? { borderColor: s.color } : {}}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
            {s.name}
            {s.id !== 'base' && (
              <span
                onClick={e => { e.stopPropagation(); removeScenario(s.id); }}
                className="ml-1 text-muted-foreground hover:text-destructive transition-colors"
              >×</span>
            )}
          </button>
        ))}
        {scenarios.length < 5 && (
          <Button variant="outline" size="sm" onClick={addScenario} className="rounded-xl h-8 gap-1 text-xs">
            <Plus className="w-3 h-3" /> Novo cenário
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: scenario editor */}
        <div className="space-y-4">
          {/* Quick templates */}
          <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Templates rápidos</p>
            <div className="grid grid-cols-1 gap-2">
              {QUICK_TEMPLATES.map(t => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.label}
                    onClick={() => applyTemplate(t)}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/40 hover:bg-muted/70 transition-colors text-left text-sm"
                  >
                    <Icon className="w-4 h-4 text-primary flex-shrink-0" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Events list */}
          <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Eventos do cenário ({currentScenario.events.length})
              </p>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowEventForm(v => !v)}
                className="h-7 text-xs gap-1 rounded-lg"
              >
                <Plus className="w-3 h-3" /> Adicionar
              </Button>
            </div>

            <AnimatePresence>
              {showEventForm && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3 overflow-hidden"
                >
                  <div>
                    <Label className="text-xs text-muted-foreground">Tipo de evento</Label>
                    <Select
                      value={newEvent.type}
                      onValueChange={v => setNewEvent(e => ({ ...e, type: v as EventType }))}
                    >
                      <SelectTrigger className="mt-1 bg-secondary border-0 rounded-xl h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_TYPES.map(t => (
                          <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Descrição</Label>
                    <Input
                      value={newEvent.label}
                      onChange={e => setNewEvent(ev => ({ ...ev, label: e.target.value }))}
                      placeholder="Ex: Parcela do carro"
                      className="mt-1 bg-secondary border-0 rounded-xl h-9"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs text-muted-foreground">Valor (R$)</Label>
                      <Input
                        type="number"
                        value={newEvent.amount || ''}
                        onChange={e => setNewEvent(ev => ({ ...ev, amount: Number(e.target.value) }))}
                        placeholder="0"
                        className="mt-1 bg-secondary border-0 rounded-xl h-9"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Início (mês)</Label>
                      <Input
                        type="number"
                        min={1}
                        max={horizon}
                        value={newEvent.startMonth}
                        onChange={e => setNewEvent(ev => ({ ...ev, startMonth: Number(e.target.value) }))}
                        className="mt-1 bg-secondary border-0 rounded-xl h-9"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Duração (meses, 0 = único)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={newEvent.durationMonths}
                      onChange={e => setNewEvent(ev => ({ ...ev, durationMonths: Number(e.target.value) }))}
                      className="mt-1 bg-secondary border-0 rounded-xl h-9"
                    />
                  </div>
                  <Button
                    onClick={addEvent}
                    disabled={!newEvent.label || newEvent.amount <= 0}
                    className="w-full rounded-xl h-9"
                  >
                    Adicionar evento
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>

            {currentScenario.events.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">
                Nenhum evento. Use um template ou adicione manualmente.
              </p>
            ) : (
              <div className="space-y-2">
                {currentScenario.events.map(ev => {
                  const evType = EVENT_TYPES.find(t => t.value === ev.type);
                  const isPositive = (evType?.sign ?? 0) > 0;
                  return (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/40"
                    >
                      <div className={`w-1.5 h-8 rounded-full flex-shrink-0 ${isPositive ? 'bg-income' : 'bg-expense'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{ev.label}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(ev.amount)} · M{ev.startMonth}
                          {ev.durationMonths > 0 ? `→M${ev.startMonth + ev.durationMonths - 1}` : ' (único)'}
                        </p>
                      </div>
                      <button
                        onClick={() => removeEvent(ev.id)}
                        className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: chart + summary */}
        <div className="lg:col-span-2 space-y-4">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card border border-border rounded-2xl p-4">
              <p className="text-xs text-muted-foreground">Saldo acumulado em {horizon} meses</p>
              <p className={`text-2xl font-bold mt-1 ${finalBalance >= 0 ? 'text-income' : 'text-expense'}`}>
                {formatCurrency(finalBalance)}
              </p>
            </div>
            {activeScenario !== 'base' && (
              <div className="bg-card border border-border rounded-2xl p-4">
                <p className="text-xs text-muted-foreground">Diferença vs. cenário base</p>
                <p className={`text-2xl font-bold mt-1 ${diff >= 0 ? 'text-income' : 'text-expense'}`}>
                  {diff >= 0 ? '+' : ''}{formatCurrency(diff)}
                </p>
              </div>
            )}
          </div>

          {/* Chart */}
          <div className="bg-card border border-border rounded-2xl p-5">
            <h3 className="font-semibold text-sm text-foreground mb-4">Projeção de Saldo Acumulado</h3>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  {projections.map(p => (
                    <linearGradient key={p.id} id={`grad-${p.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={p.color} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={p.color} stopOpacity={0.02} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10 }}
                  tickLine={false}
                  interval={Math.floor(horizon / 6) - 1}
                />
                <YAxis
                  tick={{ fontSize: 10 }}
                  tickFormatter={v => v >= 1000 || v <= -1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: number, name: string) => {
                    const s = scenarios.find(sc => sc.id === name);
                    return [formatCurrency(v), s?.name ?? name];
                  }}
                  contentStyle={{
                    background: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                  }}
                />
                <ReferenceLine y={0} stroke="hsl(var(--border))" strokeDasharray="4 4" />
                <Legend
                  formatter={name => scenarios.find(s => s.id === name)?.name ?? name}
                  wrapperStyle={{ fontSize: 11 }}
                />
                {projections.map(p => (
                  <Area
                    key={p.id}
                    type="monotone"
                    dataKey={p.id}
                    stroke={p.color}
                    fill={`url(#grad-${p.id})`}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Monthly breakdown table (active scenario) */}
          {currentScenario.events.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-5">
              <h3 className="font-semibold text-sm text-foreground mb-3">Resumo mensal — {currentScenario.name}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border">
                      <th className="text-left pb-2">Mês</th>
                      <th className="text-right pb-2">Fluxo</th>
                      <th className="text-right pb-2">Acumulado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projections.find(p => p.id === activeScenario)?.data
                      .filter((_, i) => i % Math.max(1, Math.floor(horizon / 12)) === 0 || i === horizon - 1)
                      .map(row => (
                        <tr key={row.month} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                          <td className="py-1.5 text-muted-foreground">Mês {row.month}</td>
                          <td className={`py-1.5 text-right font-medium ${row.delta >= 0 ? 'text-income' : 'text-expense'}`}>
                            {row.delta >= 0 ? '+' : ''}{formatCurrency(row.delta)}
                          </td>
                          <td className={`py-1.5 text-right font-bold ${row.balance >= 0 ? 'text-income' : 'text-expense'}`}>
                            {formatCurrency(row.balance)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


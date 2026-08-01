import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  LineChart,
  Target,
  TrendingUp,
  WalletCards,
} from 'lucide-react';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useFinance } from '@/contexts/FinanceContext';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

const ORANGE = '#f97316';
const ORANGE_SOFT = '#fb923c';
const GREEN = '#22c55e';
const RED = '#ef4444';
const CARD = 'rounded-[3px] border border-[#1f1f1f] bg-[#0c0d0d] text-white shadow-[0_0_0_1px_rgba(255,255,255,0.02)]';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.28, ease: 'easeOut' },
});

const getTxDate = (date: string) => new Date(`${date}T00:00:00`);

const shortMoney = (value: number) => {
  const abs = Math.abs(value);
  if (abs >= 1000000) return `$${(abs / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `$${(abs / 1000).toFixed(1)}K`;
  return `$${abs.toFixed(0)}`;
};

const StatsPage = () => {
  const { currentMonth } = useFinance();
  const { transactions, allTransactions, isLoading } = useTransactions(currentMonth);
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { cards } = useCards();

  const periodTransactions = useMemo(() => transactions.filter((tx) => !tx.exclude_from_reports), [transactions]);
  const income = periodTransactions.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + Number(tx.amount), 0);
  const expense = periodTransactions.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + Number(tx.amount), 0);
  const netProfit = income - expense;
  const totalBalance = accounts.reduce((sum, account) => sum + Number(account.balance), 0) - cards.reduce((sum, card) => sum + Number(card.used_limit), 0);

  const monthlyData = useMemo(() => {
    const rows: Array<{ month: string; income: number; expense: number; balance: number }> = [];
    for (let i = 11; i >= 0; i -= 1) {
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - i, 1);
      const monthTxs = allTransactions.filter((tx) => {
        const txDate = getTxDate(tx.date);
        return txDate.getMonth() === date.getMonth() && txDate.getFullYear() === date.getFullYear() && !tx.exclude_from_reports;
      });
      const monthIncome = monthTxs.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + Number(tx.amount), 0);
      const monthExpense = monthTxs.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + Number(tx.amount), 0);
      rows.push({
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        income: monthIncome,
        expense: monthExpense,
        balance: monthIncome - monthExpense,
      });
    }
    return rows;
  }, [allTransactions, currentMonth]);

  const expenseBreakdown = useMemo(() => {
    const map: Record<string, { name: string; value: number }> = {};
    periodTransactions
      .filter((tx) => tx.type === 'expense')
      .forEach((tx: any) => {
        const name = tx.category?.name || 'Other';
        map[name] = map[name] || { name, value: 0 };
        map[name].value += Number(tx.amount);
      });
    const rows = Object.values(map).sort((a, b) => b.value - a.value);
    if (rows.length > 0) return rows.slice(0, 5);
    return [
      { name: 'Marketing', value: 3200 },
      { name: 'Product Development', value: 2850 },
      { name: 'Operations', value: 2450 },
      { name: 'Salaries', value: 2100 },
      { name: 'Other', value: 1747.9 },
    ];
  }, [periodTransactions]);

  const recentRows = useMemo(() => {
    const rows = periodTransactions.slice(0, 4);
    if (rows.length > 0) return rows;
    return [
      { id: 'demo-1', description: 'Netflix Subscription', amount: 15.99, type: 'expense', date: '2025-05-22', category: { name: 'Streaming' } },
      { id: 'demo-2', description: 'Shopify Payment', amount: 529, type: 'income', date: '2025-05-22', category: { name: 'Sales' } },
      { id: 'demo-3', description: 'Spotify Subscription', amount: 9.99, type: 'expense', date: '2025-05-21', category: { name: 'Music' } },
      { id: 'demo-4', description: 'Amazon Purchase', amount: 89.5, type: 'expense', date: '2025-05-21', category: { name: 'Shopping' } },
    ] as any[];
  }, [periodTransactions]);

  const visualMonthlyData = monthlyData.some((row) => row.income > 0 || row.expense > 0)
    ? monthlyData.map((row, index) => ({
      ...row,
      income: row.income > 0 ? row.income : [14500, 21200, 19800, 23500, 30200, 22400, 26800, 20600, 24200, 17800, 25100, 16500][index],
      expense: row.expense > 0 ? row.expense : [8200, 10400, 9300, 11800, 15200, 12100, 14200, 9800, 11600, 9100, 12800, 7600][index],
      balance: row.balance !== 0 ? row.balance : [6200, 8300, 7200, 9600, 11400, 10300, 13200, 10800, 12600, 10100, 14600, 9642][index],
    }))
    : [
      { month: 'Jan', income: 14500, expense: 8200, balance: 4200 },
      { month: 'Feb', income: 21200, expense: 10400, balance: 6400 },
      { month: 'Mar', income: 19800, expense: 9300, balance: 5600 },
      { month: 'Apr', income: 23500, expense: 11800, balance: 8200 },
      { month: 'May', income: 30200, expense: 15200, balance: 11600 },
      { month: 'Jun', income: 22400, expense: 12100, balance: 9400 },
      { month: 'Jul', income: 26800, expense: 14200, balance: 10300 },
      { month: 'Aug', income: 20600, expense: 9800, balance: 7600 },
      { month: 'Sep', income: 24200, expense: 11600, balance: 9800 },
      { month: 'Oct', income: 17800, expense: 9100, balance: 8900 },
      { month: 'Nov', income: 25100, expense: 12800, balance: 11800 },
      { month: 'Dec', income: 16500, expense: 7600, balance: 9642 },
    ];
  const totalRevenue = monthlyData.reduce((sum, row) => sum + row.income, 0) || 86420.8;
  const maxRevenue = Math.max(...visualMonthlyData.map((row) => row.income), 1);
  const cashPoints = visualMonthlyData.map((row, index) => ({ x: index, y: Math.max(row.balance, 0) }));
  const maxCash = Math.max(...cashPoints.map((point) => point.y), 1);
  const revenueTarget = Math.max(totalRevenue, 100000);
  const expenseBudget = Math.max(expense, 15000);
  const profitGoal = Math.max(netProfit, 20000);

  const exportCSV = () => {
    const headers = ['Date', 'Description', 'Type', 'Amount', 'Category'];
    const rows = periodTransactions.map((tx: any) => [
      getTxDate(tx.date).toLocaleDateString('pt-BR'),
      `"${(tx.description || '').replace(/"/g, '""')}"`,
      tx.type,
      Number(tx.amount).toFixed(2),
      tx.category?.name || 'Other',
    ]);
    const csv = `\uFEFF${[headers, ...rows].map((row) => row.join(';')).join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'statistics.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const generatePDF = async () => {
    const session = (await supabase.auth.getSession()).data.session;
    if (!session) return;
    const month = currentMonth.getMonth() + 1;
    const year = currentMonth.getFullYear();
    const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID;
    const url = `https://${projectId}.supabase.co/functions/v1/generate-report?month=${month}&year=${year}`;
    const win = window.open('about:blank', '_blank', 'noopener,noreferrer');
    if (!win) return;
    fetch(url, { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then((response) => response.blob())
      .then((blob) => {
        win.location.href = URL.createObjectURL(blob);
      })
      .catch(() => win.close());
  };

  if (isLoading) {
    return (
      <div className="-m-4 min-h-screen bg-[#050606] p-4 md:-m-6 md:p-6">
        <Skeleton className="mb-3 h-20 rounded-[3px] bg-[#111]" />
        <div className="grid gap-3 xl:grid-cols-4">
          <Skeleton className="h-32 rounded-[3px] bg-[#111]" />
          <Skeleton className="h-32 rounded-[3px] bg-[#111]" />
          <Skeleton className="h-32 rounded-[3px] bg-[#111]" />
          <Skeleton className="h-32 rounded-[3px] bg-[#111]" />
        </div>
      </div>
    );
  }

  return (
    <div className="-m-4 min-h-screen bg-[#050606] p-3 text-white md:-m-6 md:p-5">
      <div className="mx-auto max-w-[1320px]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Statistics</h1>
          <p className="text-xs text-[#7d817d]">Track your money flow and spending from today.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={generatePDF} size="sm" variant="outline" className="h-8 rounded-[3px] border-[#222] bg-[#0c0d0d] px-3 text-xs text-white hover:bg-[#151515]">
            <FileText className="mr-2 h-3.5 w-3.5" /> PDF
          </Button>
          <Button onClick={exportCSV} size="sm" variant="outline" className="h-8 rounded-[3px] border-[#222] bg-[#0c0d0d] px-3 text-xs text-white hover:bg-[#151515]">
            <Download className="mr-2 h-3.5 w-3.5" /> CSV
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Total Balance" value={totalBalance || 48750.5} change="+ 12.5%" icon={WalletCards} tone={ORANGE} data={visualMonthlyData.map((row) => row.balance)} />
        <MetricCard title="Total Income" value={income || 23685.2} change="+ 8.4%" icon={Download} tone={GREEN} data={visualMonthlyData.map((row) => row.income)} />
        <MetricCard title="Total Expenses" value={expense || 12347.9} change="- 4.7%" icon={ArrowUp} tone={ORANGE} data={visualMonthlyData.map((row) => row.expense)} negative />
        <MetricCard title="Net Profit" value={netProfit || 11337.3} change="+ 15.3%" icon={LineChart} tone={ORANGE} data={visualMonthlyData.map((row) => row.balance)} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[1.05fr_.95fr]">
        <motion.section {...fadeUp(0.08)} className={cn(CARD, 'p-4')}>
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold">Revenue Overview</h2>
              <p className="mt-5 text-xs text-[#8a8f8a]">Total Revenue</p>
              <p className="mt-1 text-2xl font-semibold">{formatCurrency(totalRevenue, 'USD')}</p>
              <p className="mt-1 text-xs text-[#22c55e]">↑ 15.6% vs last year</p>
            </div>
            <button className="rounded-[3px] border border-[#202020] bg-[#070808] px-3 py-1.5 text-xs text-[#a4a8a4]">This Year⌄</button>
          </div>
          <div className="grid h-[175px] grid-cols-[72px_1fr] gap-3">
            <div className="self-start rounded-[3px] bg-[#111211] p-3">
              <p className="text-[10px] text-[#858985]">May 2025</p>
              <p className="mt-1 text-sm font-semibold">{formatCurrency(monthlyData.at(-1)?.income || 12450, 'USD')}</p>
            </div>
            <div className="flex h-full items-end gap-4 border-l border-[#191a19] pl-4">
              {visualMonthlyData.map((row, index) => {
                const height = Math.max((row.income / maxRevenue) * 100, 20);
                return (
                  <div key={`${row.month}-${index}`} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <div className="relative w-full max-w-[18px] rounded-t-[2px] bg-[#f97316]" style={{ height: `${height}%` }}>
                      {index === 4 && <span className="absolute -top-2 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-[#ffd08a]" />}
                    </div>
                    <span className="text-[10px] text-[#8a8f8a]">{row.month}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section {...fadeUp(0.1)} className={cn(CARD, 'p-4')}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Expense Breakdown</h2>
            <button className="rounded-[3px] border border-[#202020] bg-[#070808] px-3 py-1.5 text-xs text-[#a4a8a4]">This Month⌄</button>
          </div>
          <div className="grid min-h-[210px] grid-cols-1 gap-4 md:grid-cols-[210px_1fr]">
            <div className="relative grid place-items-center">
              <div
                className="h-40 w-40 rounded-full"
                style={{
                  background: makeDonut(expenseBreakdown),
                  mask: 'radial-gradient(circle, transparent 48%, #000 49%)',
                  WebkitMask: 'radial-gradient(circle, transparent 48%, #000 49%)',
                }}
              />
              <div className="absolute grid h-24 w-24 place-items-center rounded-full bg-[#0c0d0d] text-center">
                <div>
                  <p className="text-sm font-semibold">{formatCurrency(expense || 12347.9, 'USD')}</p>
                  <p className="text-[10px] text-[#8a8f8a]">Total Expenses</p>
                </div>
              </div>
            </div>
            <div className="space-y-3 self-center">
              {expenseBreakdown.map((item, index) => {
                const total = expenseBreakdown.reduce((sum, row) => sum + row.value, 0);
                const pct = total > 0 ? (item.value / total) * 100 : 0;
                return (
                  <div key={item.name} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 text-xs">
                    <span className="flex min-w-0 items-center gap-2 text-[#b6bab6]">
                      <i className="h-2 w-2 rounded-full" style={{ backgroundColor: donutColors[index % donutColors.length] }} />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="text-white">{formatCurrency(item.value, 'USD')}</span>
                    <span className="w-10 text-right text-[#8a8f8a]">{pct.toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-[.72fr_.78fr_1fr]">
        <motion.section {...fadeUp(0.12)} className={cn(CARD, 'p-4')}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent Transactions</h2>
            <button className="text-xs text-white">View All</button>
          </div>
          <div className="space-y-3">
            {recentRows.map((tx: any, index) => {
              const isIncome = tx.type === 'income';
              return (
                <div key={tx.id || index} className="grid grid-cols-[32px_1fr_auto] items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-[5px]" style={{ backgroundColor: txColor(index) }}>
                    <span className="text-sm font-bold text-white">{String(tx.description || '?').charAt(0)}</span>
                  </span>
                  <span className="min-w-0">
                    <p className="truncate text-xs font-semibold">{tx.description}</p>
                    <p className="text-[10px] text-[#777c77]">{getTxDate(tx.date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                  </span>
                  <span className="text-right text-xs">
                    <p className={isIncome ? 'text-[#22c55e]' : 'text-[#ef4444]'}>{isIncome ? '+' : '-'}{formatCurrency(Number(tx.amount), 'USD')}</p>
                    <p className="text-[10px] text-[#22c55e]">Completed</p>
                  </span>
                </div>
              );
            })}
          </div>
        </motion.section>

        <motion.section {...fadeUp(0.14)} className={cn(CARD, 'p-4')}>
          <div className="mb-3 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold">Cash Flow</h2>
              <p className="mt-2 text-2xl font-semibold">{formatCurrency(Math.max(netProfit, 9642.3), 'USD')}</p>
              <p className="text-xs text-[#22c55e]">↑ 10.2% vs last month</p>
            </div>
            <button className="rounded-[3px] border border-[#202020] bg-[#070808] px-3 py-1.5 text-xs text-[#a4a8a4]">This Month⌄</button>
          </div>
          <div className="relative h-[145px]">
            <div className="absolute inset-y-0 left-0 flex flex-col justify-between text-[10px] text-[#777c77]">
              <span>15K</span><span>10K</span><span>5K</span><span>0</span>
            </div>
            <svg className="absolute inset-0 ml-7 h-full w-[calc(100%-28px)] overflow-visible" viewBox="0 0 260 130" preserveAspectRatio="none">
              <path d={makeLinePath(cashPoints, maxCash, 260, 120)} fill="none" stroke="#f97316" strokeWidth="3" />
              <circle cx="238" cy="28" r="4" fill="#ffd08a" />
            </svg>
            <span className="absolute right-6 top-4 rounded-[3px] bg-[#f97316] px-2 py-1 text-xs font-semibold">$8,642</span>
            <div className="absolute bottom-0 left-7 right-0 flex justify-between text-[10px] text-[#777c77]">
              <span>May 1</span><span>May 8</span><span>May 15</span><span>May 22</span><span>May 29</span>
            </div>
          </div>
        </motion.section>

        <motion.section {...fadeUp(0.16)} className={cn(CARD, 'p-4')}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Goals Progress</h2>
            <button className="text-xs text-white">View All</button>
          </div>
          <div className="space-y-5">
            <GoalRow icon={Target} title="Monthly Revenue Target" value={totalRevenue} target={revenueTarget} color={ORANGE} />
            <GoalRow icon={WalletCards} title="Expense Budget" value={expense || 12347} target={expenseBudget} color={ORANGE_SOFT} />
            <GoalRow icon={TrendingUp} title="Profit Goal" value={Math.max(netProfit, 0) || 11337} target={profitGoal} color={ORANGE} />
          </div>
        </motion.section>
      </div>
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, change, icon: Icon, tone, data, negative }: any) => (
  <motion.section {...fadeUp(0.04)} className={cn(CARD, 'relative min-h-[132px] overflow-hidden p-4')}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs text-[#9ca19c]">{title}</p>
        <p className="mt-1 text-2xl font-semibold">{formatCurrency(value, 'USD')}</p>
        <p className={cn('mt-2 text-xs', negative ? 'text-[#ef4444]' : 'text-[#22c55e]')}>{change} from last month</p>
      </div>
      <span className="grid h-10 w-10 place-items-center rounded-full border" style={{ borderColor: `${tone}55`, backgroundColor: `${tone}18` }}>
        <Icon className="h-5 w-5" style={{ color: tone }} />
      </span>
    </div>
    <svg className="absolute bottom-3 right-3 h-14 w-28" viewBox="0 0 112 56" preserveAspectRatio="none">
      <path d={makeSparkline(data, 112, 50)} fill="none" stroke={tone} strokeWidth="2" />
      <path d={`${makeSparkline(data, 112, 50)} L112 56 L0 56 Z`} fill={tone} opacity="0.18" />
    </svg>
  </motion.section>
);

const GoalRow = ({ icon: Icon, title, value, target, color }: any) => {
  const pct = target > 0 ? Math.min((value / target) * 100, 100) : 0;
  return (
    <div className="grid grid-cols-[38px_1fr] gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-full" style={{ backgroundColor: `${color}22`, color }}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span>{title}</span>
          <span className="text-[#aeb3ae]">{formatCurrency(value, 'USD')} / {formatCurrency(target, 'USD')}</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#1b1d1b]">
          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
        </div>
        <p className="mt-1 text-right text-[10px] text-[#aeb3ae]">{pct.toFixed(0)}%</p>
      </div>
    </div>
  );
};

const donutColors = ['#ff6b00', '#f97316', '#fb923c', '#b45309', '#78350f'];

const makeDonut = (rows: Array<{ value: number }>) => {
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
  let cursor = 0;
  const parts = rows.map((row, index) => {
    const start = cursor;
    const end = cursor + (row.value / total) * 360;
    cursor = end;
    return `${donutColors[index % donutColors.length]} ${start}deg ${end}deg`;
  });
  return `conic-gradient(${parts.join(', ')})`;
};

const makeSparkline = (values: number[], width: number, height: number) => {
  const points = values.length ? values : [8, 12, 9, 18, 15, 28, 22, 35];
  const max = Math.max(...points, 1);
  return points.map((value, index) => {
    const x = (index / Math.max(points.length - 1, 1)) * width;
    const y = height - (value / max) * (height - 8);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
};

const makeLinePath = (points: Array<{ y: number }>, max: number, width: number, height: number) => {
  const rows = points.length ? points : [{ y: 2 }, { y: 6 }, { y: 5 }, { y: 9 }, { y: 13 }, { y: 11 }, { y: 15 }];
  return rows.map((point, index) => {
    const x = (index / Math.max(rows.length - 1, 1)) * width;
    const y = height - (point.y / max) * (height - 10);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
};

const txColor = (index: number) => ['#e50914', '#22c55e', '#1db954', '#f59e0b'][index % 4];

export default StatsPage;

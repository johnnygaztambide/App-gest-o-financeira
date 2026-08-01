import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useProfile } from '@/shared/hooks/useProfile';
import { useFinance } from '@/contexts/FinanceContext';
import { useDashboardSummary, useMoneyFlow } from './hooks/useDashboard';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronsUpDown,
  CreditCard,
  Filter,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useMemo, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/format';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, duration: 0.35, ease: 'easeOut' },
});

const cardClass = 'rounded-[22px] bg-card text-card-foreground border border-border/60 shadow-none';

const formatPercent = (value: number | null, fallback: number) => {
  const next = value ?? fallback;
  const sign = next > 0 ? '+' : '';
  return `${sign}${Math.round(next)}%`;
};

const shortMoney = (value: number) => {
  if (Math.abs(value) >= 1000) return `$${Math.round(value / 1000)}k`;
  return `$${Math.round(value)}`;
};

const Dashboard = () => {
  const { currentMonth } = useFinance();
  const { user } = useAuth();
  const { accounts, isLoading: accLoading } = useAccounts();
  const { transactions, isLoading: txLoading } = useTransactions(currentMonth);
  const { goals } = useGoals();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showValues = !(profile?.hide_values);

  useEffect(() => {
    if (!user?.id) return;
    const month = currentMonth.getMonth() + 1;
    const year = currentMonth.getFullYear();
    const prefetch = (key: string[], fn: () => Promise<unknown>) =>
      queryClient.prefetchQuery({ queryKey: key, queryFn: fn, staleTime: 60_000 });

    prefetch(['budgets', user.id, month, year], async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*, categories(name, icon, color)')
        .eq('user_id', user.id)
        .eq('month', month)
        .eq('year', year);
      if (error) throw error;
      return data;
    });
    prefetch(['credit_cards', user.id], async () => {
      const { data, error } = await supabase
        .from('credit_cards')
        .select('*')
        .eq('user_id', user.id)
        .order('sort_order');
      if (error) throw error;
      return data;
    });
  }, [user?.id, currentMonth, queryClient]);

  const { data: summary, comparison, isLoading: summaryLoading } = useDashboardSummary(currentMonth);
  const { data: flowData } = useMoneyFlow(currentMonth);

  const totalBalance = summary?.total_balance ?? accounts.reduce((sum, account) => sum + Number(account.balance), 0);
  const income = summary?.income ?? 0;
  const expense = summary?.expense ?? 0;
  const totalSavings = summary?.total_savings ?? goals.reduce((sum, goal) => sum + Number(goal.current_amount), 0);
  const revenue = Math.max(income - expense, 0);
  const spendingLimit = Math.max(expense * 1.35, expense + 1000, 5500);
  const spentPercent = Math.min((expense / spendingLimit) * 100, 100);
  const greetingName = profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'Sajibur';
  const isLoading = accLoading || txLoading || summaryLoading;

  const walletCards = useMemo(() => {
    const topAccounts = accounts
      .filter((account) => !account.archived)
      .slice(0, 3)
      .map((account, index) => ({
        code: ['USD', 'EUR', 'GBP'][index] || account.name.slice(0, 3).toUpperCase(),
        flag: ['🇺🇸', '🇩🇪', '🇬🇧'][index] || '💳',
        amount: Number(account.balance),
        active: account.include_in_total,
        limit: index === 0 ? '$10k a month' : index === 1 ? '€8k a month' : '£7.5k a month',
      }));

    if (topAccounts.length > 0) return topAccounts;
    return [
      { code: 'USD', flag: '🇺🇸', amount: 22678, active: true, limit: '$10k a month' },
      { code: 'EUR', flag: '🇩🇪', amount: 18345, active: true, limit: '€8k a month' },
      { code: 'GBP', flag: '🇬🇧', amount: 15000, active: false, limit: '£7.5k a month' },
    ];
  }, [accounts]);

  const chartData = useMemo(() => {
    const fallback = [
      { month: 'Jan', income: 36, expense: 22 },
      { month: 'Feb', income: 42, expense: 17 },
      { month: 'Mar', income: 35, expense: 14 },
      { month: 'Apr', income: 39, expense: 20 },
      { month: 'May', income: 43, expense: 17 },
      { month: 'Jun', income: 49, expense: 28 },
      { month: 'Jul', income: 40, expense: 21 },
      { month: 'Aug', income: 32, expense: 14 },
    ];

    if (!flowData?.length) return fallback;
    return flowData.slice(-8).map((item) => ({
      month: item.month.slice(0, 3),
      income: Math.min(Math.max(Number(item.income) / 1000, 1), 50),
      expense: Math.min(Math.max(Number(item.expense) / 1000, 1), 50),
    }));
  }, [flowData]);

  const recentRows = useMemo(() => {
    const seeded = [
      { id: 'INV_000076', activity: 'Mobile App Purchase', price: 25500, status: 'Completed', date: '17 Apr, 2026 03:45 PM', icon: '📱' },
      { id: 'INV_000075', activity: 'Hotel Booking', price: 32750, status: 'Pending', date: '15 Apr, 2026 11:30 AM', icon: '✈️' },
      { id: 'INV_000074', activity: 'Flight Ticket Booking', price: 40200, status: 'Completed', date: '15 Apr, 2026 12:00 PM', icon: '🛫' },
      { id: 'INV_000073', activity: 'Grocery Purchase', price: 50200, status: 'In Progress', date: '14 Apr, 2026 09:15 PM', icon: '✨' },
      { id: 'INV_000072', activity: 'Software License', price: 15900, status: 'Completed', date: '10 Apr, 2026 06:00 AM', icon: '🔺' },
    ];

    if (!transactions.length) return seeded;
    return transactions.slice(0, 5).map((tx, index) => ({
      id: `INV_${String(76 - index).padStart(6, '0')}`,
      activity: tx.description,
      price: Number(tx.amount),
      status: tx.paid ? 'Completed' : 'Pending',
      date: new Date(`${tx.date}T12:00:00`).toLocaleString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      icon: tx.category?.icon || (tx.type === 'income' ? '💵' : '🧾'),
    }));
  }, [transactions]);

  const metrics = [
    {
      title: 'Total Earnings',
      value: income,
      change: formatPercent(comparison?.income_change_pct ?? null, 7),
      icon: Wallet,
      highlighted: true,
    },
    {
      title: 'Total Spending',
      value: expense,
      change: formatPercent(comparison?.expense_change_pct ?? null, -5),
      icon: ShoppingBag,
      highlighted: false,
    },
    {
      title: 'Total Income',
      value: totalSavings,
      change: formatPercent(comparison?.savings_change_pct ?? null, 8),
      icon: CreditCard,
      highlighted: false,
    },
    {
      title: 'Total Revenue',
      value: revenue,
      change: formatPercent(comparison?.balance_change_pct ?? null, 4),
      icon: Wallet,
      highlighted: false,
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-[22px]" />
          <Skeleton className="h-80 rounded-[22px]" />
          <Skeleton className="h-80 rounded-[22px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="-m-4 min-h-screen bg-background p-4 text-foreground md:-m-6 md:p-6">
      <motion.header {...fadeUp()} className="mb-7">
        <h1 className="text-[34px] font-semibold leading-tight tracking-normal text-foreground md:text-[42px]">
          Good morning, {greetingName}
        </h1>
        <p className="mt-2 text-[15px] text-[#6d6d6d]">
          Stay on top of your tasks, monitor progress, and track status.
        </p>
      </motion.header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_1fr_1fr]">
        <motion.section {...fadeUp(0.04)} className={cn(cardClass, 'p-4')}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[15px] text-[#6b6b6b]">Total Balance</p>
              <p className="mt-1 text-[30px] font-semibold tracking-normal">
                {showValues ? formatCurrency(totalBalance, 'USD') : '••••••'}
              </p>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="rounded-full bg-[#eaf8ef] px-2 py-1 font-medium text-[#25a456]">
                  ↑ {formatPercent(comparison?.balance_change_pct ?? null, 5)}
                </span>
                <span className="text-[#6f6f6f]">than last month</span>
              </div>
            </div>
            <button className="flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs text-muted-foreground">
              <span>🇺🇸</span> USD <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={() => navigate('/transactions')} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#25a456] text-sm font-medium text-white">
              <Send className="h-4 w-4" /> Transfer
            </button>
            <button onClick={() => navigate('/transactions')} className="flex h-11 items-center justify-center gap-2 rounded-full bg-muted/60 text-sm font-medium text-foreground">
              <ArrowDownLeft className="h-4 w-4" /> Request
            </button>
          </div>

          <div className="mt-5 rounded-2xl bg-muted/45 p-3">
            <div className="mb-3 flex items-center gap-1 text-sm">
              <span className="font-medium">Wallets</span>
              <span className="text-[#8b8b8b]">| Total {Math.max(accounts.length, 6)} wallets</span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {walletCards.map((wallet) => (
                <div key={wallet.code} className="rounded-xl bg-background p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      <span>{wallet.flag}</span> {wallet.code}
                    </div>
                    <MoreHorizontal className="h-4 w-4 text-[#969696]" />
                  </div>
                  <p className="mt-3 text-sm font-semibold">{showValues ? shortMoney(wallet.amount) : '••••'}</p>
                  <p className="text-[10px] text-[#858585]">Limit is {wallet.limit}</p>
                  <p className={cn('mt-2 text-[10px] font-medium', wallet.active ? 'text-[#29a763]' : 'text-[#e37755]')}>
                    {wallet.active ? 'Active' : 'Inactive'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section {...fadeUp(0.08)} className={cn(cardClass, 'grid grid-cols-1 gap-4 p-4 sm:grid-cols-2')}>
          {metrics.map(({ title, value, change, icon: Icon, highlighted }) => (
            <div
              key={title}
              className={cn(
                'min-h-[142px] rounded-2xl p-4',
                highlighted ? 'bg-[#25a456] text-white' : 'bg-muted/55 text-foreground'
              )}
            >
              <div className="flex items-center justify-between">
                <p className={cn('text-[15px]', highlighted ? 'text-white/90' : 'text-foreground')}>{title}</p>
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-full', highlighted ? 'bg-white/20' : 'bg-background')}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-8 text-[32px] font-semibold leading-none">{showValues ? shortMoney(value) : '••••'}</p>
              <div className="mt-4 flex items-center gap-2 text-xs">
                <span className={cn('rounded-full px-2 py-1 font-medium', highlighted ? 'bg-white/16 text-white' : 'bg-[#e8f8ee] text-[#25a456] dark:bg-[#153c29] dark:text-[#8ee2b0]')}>
                  ↑ {change}
                </span>
                <span className={highlighted ? 'text-white/70' : 'text-muted-foreground'}>This month</span>
              </div>
            </div>
          ))}
        </motion.section>

        <motion.section {...fadeUp(0.12)} className={cn(cardClass, 'p-4')}>
          <h2 className="text-xl font-semibold">Total Income</h2>
          <p className="mt-1 text-sm text-[#777]">View your income in a certain period of time</p>
          <div className="mt-4 rounded-2xl bg-muted/45 p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">Profit and Loss</p>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded bg-[#25a456]" /> Profit</span>
                <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded bg-[#202018] dark:bg-[#d9dfd6]" /> Loss</span>
              </div>
            </div>
            <div className="h-[190px]">
              <div className="grid h-full grid-cols-[32px_1fr] grid-rows-[1fr_20px]">
                <div className="relative row-start-1 text-[11px] text-[#8b8b8b]">
                  {['50k', '40k', '30k', '20k', '10k', '00'].map((label, index) => (
                    <span
                      key={label}
                      className="absolute right-2 -translate-y-1/2"
                      style={{ top: `${(index / 5) * 100}%` }}
                    >
                      {label}
                    </span>
                  ))}
                </div>

                <div className="relative row-start-1">
                  {[0, 1, 2, 3, 4, 5].map((line) => (
                    <span
                      key={line}
                      className="absolute left-0 right-0 border-t border-dashed border-border"
                      style={{ top: `${(line / 5) * 100}%` }}
                    />
                  ))}

                  <div className="absolute inset-0 flex items-end justify-between px-1">
                    {chartData.map((item) => {
                      const max = 50;
                      const totalHeight = Math.max((item.income / max) * 100, 8);
                      const lossHeight = Math.min((item.expense / max) * 100, totalHeight - 4);
                      const gapHeight = 4;
                      const profitHeight = Math.max(totalHeight - lossHeight - gapHeight, 8);

                      return (
                        <div key={item.month} className="flex h-full w-[28px] items-end justify-center">
                          <div className="flex w-[24px] flex-col justify-end" style={{ height: `${totalHeight}%` }}>
                            <div
                              className="rounded-[8px]"
                              style={{
                                height: `${profitHeight}%`,
                                background:
                                  'repeating-linear-gradient(-35deg, #25a456 0 3px, #1f8f4d 3px 5px, #25a456 5px 8px)',
                              }}
                            />
                            <div
                              className="shrink-0"
                              style={{ height: `${gapHeight}%` }}
                            />
                            <div
                              className="rounded-t-[7px] rounded-b-[3px] bg-[#202018] dark:bg-[#d9dfd6]"
                              style={{ height: `${Math.max(lossHeight, 7)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="col-start-2 row-start-2 flex items-end justify-between px-1 pt-1 text-[11px] text-[#777]">
                  {chartData.map((item) => (
                    <span key={item.month} className="w-[28px] text-center">
                      {item.month}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.section>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_2fr]">
        <div className="space-y-5">
          <motion.section {...fadeUp(0.16)} className={cn(cardClass, 'p-4')}>
            <h2 className="text-lg font-semibold">Monthly Spending Limit</h2>
            <div className="mt-8 h-3 overflow-hidden rounded-full bg-[repeating-linear-gradient(115deg,#ececec_0,#ececec_3px,#f8f8f8_3px,#f8f8f8_7px)]">
              <div className="h-full rounded-full bg-[#25a456]" style={{ width: `${spentPercent}%` }} />
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span><strong>{showValues ? formatCurrency(expense, 'USD') : '••••'}</strong> spent out of</span>
              <span>{showValues ? formatCurrency(spendingLimit, 'USD') : '••••'}</span>
            </div>
          </motion.section>

          <motion.section {...fadeUp(0.2)} className={cn(cardClass, 'p-4')}>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-border">
                  <CreditCard className="h-5 w-5" />
                </span>
                <h2 className="text-lg font-semibold">My Cards</h2>
              </div>
              <button onClick={() => navigate('/cards')} className="flex h-8 items-center gap-1 rounded-full bg-muted/60 px-3 text-sm font-medium">
                <Plus className="h-3.5 w-3.5" /> Add new
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="relative min-h-[150px] overflow-hidden rounded-xl bg-[#202018] p-4 text-white dark:bg-[#eef2ea] dark:text-[#10140f] dark:[&_strong]:text-[#10140f]">
                <div className="flex items-center justify-between">
                  <span className="text-lg">⌁</span>
                  <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-[#202018] dark:bg-[#10140f] dark:text-white">Active</span>
                  <span className="flex -space-x-2"><i className="h-5 w-5 rounded-full bg-red-500" /><i className="h-5 w-5 rounded-full bg-amber-400" /></span>
                </div>
                <div className="absolute left-[42%] top-[42%] h-14 w-20 -translate-x-1/2 -translate-y-1/2 rounded bg-white/5 dark:bg-[#10140f]/10" />
                <div className="mt-16 grid grid-cols-3 gap-2 text-[10px] text-white/70 dark:text-[#10140f]/65">
                  <span>Card Number<br /><strong className="text-white">•••• •••• 6782</strong></span>
                  <span>EXP<br /><strong className="text-white">09/29</strong></span>
                  <span>CVV<br /><strong className="text-white">611</strong></span>
                </div>
              </div>
              <div className="relative min-h-[150px] overflow-hidden rounded-xl bg-[#25a456] p-4 text-white">
                <div className="flex items-center justify-between">
                  <span className="text-lg">⌁</span>
                  <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-[#25a456]">Active</span>
                </div>
                <span className="absolute left-8 top-16 text-xl">✦</span>
                <span className="absolute left-14 top-24 text-lg">✦</span>
                <div className="mt-20 text-[10px] text-white/75">
                  Card Number<br /><strong className="text-white">•••• •••• 4356</strong>
                </div>
              </div>
            </div>
          </motion.section>
        </div>

        <motion.section {...fadeUp(0.18)} className={cn(cardClass, 'min-w-0 p-4')}>
          <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h2 className="text-xl font-semibold">Recent Activities</h2>
            <div className="flex gap-2">
              <div className="flex h-10 w-full items-center gap-2 rounded-xl border border-border px-3 md:w-56">
                <Search className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Search</span>
              </div>
              <button className="flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm">
                Filter <Filter className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border">
            <div className="hidden grid-cols-[36px_1fr_1.4fr_0.7fr_0.8fr_1.2fr_32px] bg-muted/45 px-4 py-4 text-sm text-muted-foreground md:grid">
              <span className="h-4 w-4 rounded border border-border" />
              <span>Order ID</span>
              <span>Activity</span>
              <span>Price</span>
              <span>Status</span>
              <span>Date</span>
              <span />
            </div>
            {recentRows.map((row, index) => {
              const statusColor = row.status === 'Completed' ? 'bg-[#43b488]' : row.status === 'Pending' ? 'bg-[#e71919]' : 'bg-[#f3d318]';
              return (
                <div key={`${row.id}-${index}`} className="grid grid-cols-[28px_1fr_auto] gap-3 border-t border-border px-4 py-4 text-sm md:grid-cols-[36px_1fr_1.4fr_0.7fr_0.8fr_1.2fr_32px] md:items-center">
                  <span className={cn('mt-1 flex h-4 w-4 items-center justify-center rounded border md:mt-0', index === 3 ? 'border-[#25a456] bg-[#25a456]' : 'border-border')}>
                    {index === 3 && <Check className="h-3 w-3 text-white" />}
                  </span>
                  <span className="font-medium">{row.id}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-5 w-5 items-center justify-center rounded text-base">{row.icon}</span>
                    <span className="truncate">{row.activity}</span>
                  </span>
                  <span>{showValues ? formatCurrency(row.price, 'USD') : '••••'}</span>
                  <span className="flex items-center gap-1.5"><i className={cn('h-1.5 w-1.5 rounded-full', statusColor)} /> {row.status}</span>
                  <span className="text-muted-foreground">{row.date}</span>
                  <MoreHorizontal className="h-4 w-4 text-[#808080]" />
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default Dashboard;

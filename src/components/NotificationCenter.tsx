import { Check, AlertCircle, Target, PieChart, CreditCard } from 'lucide-react';
import { LordIcon } from '@/shared/components/LordIcon';
import { LORDICON } from '@/shared/components/icons/lordicon-catalog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { useGoals } from '@/features/goals/hooks/useGoals';
import { useCards } from '@/features/cards/hooks/useCards';
import { useCategories } from '@/shared/hooks/useCategories';
import { useFinance } from '@/contexts/FinanceContext';
import { useState, useMemo, useEffect, useCallback } from 'react';

import { useNavigate } from 'react-router-dom';
import { formatCurrency } from '@/lib/format';

interface Notification {
  id: string;
  type: 'warning' | 'success' | 'info';
  title: string;
  description: string;
  icon: typeof AlertCircle;
  action?: { label: string; path: string };
  priority: number; // lower = more urgent
}

const STORAGE_KEY = 'dismissed_notifications';
const DISMISS_TTL = 24 * 60 * 60 * 1000; // 24h

const loadDismissed = (): Record<string, number> => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const now = Date.now();
    // Clean expired
    const cleaned: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (now - (v as number) < DISMISS_TTL) cleaned[k] = v as number;
    }
    return cleaned;
  } catch { return {}; }
};

const saveDismissed = (dismissed: Record<string, number>) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dismissed));
};

export const NotificationCenter = () => {
  const navigate = useNavigate();
  const { currentMonth } = useFinance();
  const { transactions } = useTransactions(currentMonth);
  const { budgets } = useBudgets(currentMonth);
  const { goals } = useGoals();
  const { cards } = useCards();
  const { categories } = useCategories();

  const [dismissed, setDismissed] = useState<Record<string, number>>(loadDismissed);

  useEffect(() => { saveDismissed(dismissed); }, [dismissed]);

  const dismissOne = useCallback((id: string) => {
    setDismissed(prev => ({ ...prev, [id]: Date.now() }));
  }, []);

  const dismissAll = useCallback((ids: string[]) => {
    const now = Date.now();
    setDismissed(prev => {
      const next = { ...prev };
      ids.forEach(id => { next[id] = now; });
      return next;
    });
  }, []);

  const notifications = useMemo(() => {
    const notifs: Notification[] = [];
    const now = new Date();
    const next7 = new Date(now);
    next7.setDate(next7.getDate() + 7);

    // 1. Overdue bills
    const upcomingBills = transactions.filter((tx: any) => {
      if (tx.paid || tx.type === 'income') return false;
      const txDate = new Date(tx.date);
      return txDate <= next7;
    });

    const overdue = upcomingBills.filter((tx: any) => new Date(tx.date) < now);
    if (overdue.length > 0) {
      notifs.push({
        id: 'overdue',
        type: 'warning',
        title: `${overdue.length} conta(s) vencida(s)`,
        description: `Total: ${formatCurrency(overdue.reduce((s: number, t: any) => s + Number(t.amount), 0))}`,
        icon: AlertCircle,
        action: { label: 'Ver transações', path: '/transactions' },
        priority: 0,
      });
    }

    // 2. Upcoming bills
    const upcoming = upcomingBills.filter((tx: any) => {
      const d = new Date(tx.date);
      return d >= now && d <= next7;
    });
    if (upcoming.length > 0) {
      notifs.push({
        id: 'upcoming',
        type: 'info',
        title: `${upcoming.length} conta(s) nos próximos 7 dias`,
        description: `Total: ${formatCurrency(upcoming.reduce((s: number, t: any) => s + Number(t.amount), 0))}`,
        icon: AlertCircle,
        action: { label: 'Ver transações', path: '/transactions' },
        priority: 5,
      });
    }

    // 3. Budget exceeded / near limit
    budgets.forEach((b: any) => {
      const spent = transactions
        .filter((t: any) => t.type === 'expense' && t.category_id === b.category_id)
        .reduce((s: number, t: any) => s + Number(t.amount), 0);
      const planned = Number(b.planned_amount);
      if (planned > 0 && spent >= planned) {
        const cat = categories.find(c => c.id === b.category_id);
        notifs.push({
          id: `budget_${b.id}`,
          type: 'warning',
          title: `Orçamento excedido: ${cat?.name || 'Categoria'}`,
          description: `${formatCurrency(spent)} de ${formatCurrency(planned)}`,
          icon: PieChart,
          action: { label: 'Ver orçamentos', path: '/budgets' },
          priority: 1,
        });
      } else if (planned > 0 && spent >= planned * 0.8) {
        const cat = categories.find(c => c.id === b.category_id);
        notifs.push({
          id: `budget_warn_${b.id}`,
          type: 'info',
          title: `Orçamento quase no limite: ${cat?.name || 'Categoria'}`,
          description: `${((spent / planned) * 100).toFixed(0)}% utilizado`,
          icon: PieChart,
          action: { label: 'Ver orçamentos', path: '/budgets' },
          priority: 4,
        });
      }
    });

    // 4. Goals reached
    goals.forEach(goal => {
      if (goal.current_amount >= goal.target_amount && goal.target_amount > 0) {
        notifs.push({
          id: `goal_${goal.id}`,
          type: 'success',
          title: `Meta alcançada: ${goal.name}! 🎉`,
          description: formatCurrency(goal.current_amount),
          icon: Target,
          action: { label: 'Ver metas', path: '/goals' },
          priority: 8,
        });
      }
    });

    // 5. Card limit high
    cards.forEach(card => {
      if (card.archived) return;
      const usage = Number(card.used_limit) / Number(card.card_limit);
      if (usage >= 0.9) {
        notifs.push({
          id: `card_${card.id}`,
          type: 'warning',
          title: `Limite alto: ${card.name}`,
          description: `${(usage * 100).toFixed(0)}% do limite usado`,
          icon: CreditCard,
          action: { label: 'Ver cartões', path: '/cards' },
          priority: 2,
        });
      }
    });

    // Filter dismissed and sort by priority (urgent first)
    return notifs
      .filter(n => !dismissed[n.id])
      .sort((a, b) => a.priority - b.priority);
  }, [transactions, budgets, goals, cards, categories, dismissed]);

  const unreadCount = notifications.length;

  // Group: urgent (warning) first, then info/success
  const urgentNotifs = notifications.filter(n => n.type === 'warning');
  const otherNotifs = notifications.filter(n => n.type !== 'warning');

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          className="relative h-9 w-9 rounded-xl border border-border/50 bg-card/60 backdrop-blur-sm text-muted-foreground hover:bg-accent hover:border-border hover:text-accent-foreground transition-all duration-200 inline-flex items-center justify-center"
          aria-label="Notificações"
        >
          <LordIcon 
            src={LORDICON.bellRing} 
            size={20} 
            trigger={unreadCount > 0 ? 'loop' : 'hover'}
          />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="w-80 rounded-2xl shadow-2xl p-2 flex flex-col gap-1.5"
        align="end"
      >
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-2 pt-1 pb-0.5">
          <h3 className="font-semibold text-sm">Notificações</h3>
          {notifications.length > 0 && (
            <button
              onClick={() => dismissAll(notifications.map(n => n.id))}
              className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
            >
              Limpar todas
            </button>
          )}
        </div>

        {/* ── Empty state ── */}
        {notifications.length === 0 ? (
          <div className="rounded-xl bg-muted/80 px-4 py-6 text-center flex flex-col items-center gap-2">
            <Check className="w-7 h-7 text-primary" />
            <p className="text-sm font-medium">Tudo em dia! 🎉</p>
            <p className="text-xs text-muted-foreground">Nenhuma notificação pendente.</p>
          </div>
        ) : (
          <>
            {/* Urgentes — card vermelho */}
            {urgentNotifs.length > 0 && (
              <div className="rounded-xl bg-muted/80 overflow-hidden">
                <p className="text-[10px] font-semibold text-destructive uppercase tracking-widest px-3 pt-2.5 pb-1">
                  Urgente
                </p>
                <div className="pb-1 max-h-52 overflow-y-auto">
                  {urgentNotifs.map(notif => (
                    <NotifItem key={notif.id} notif={notif} onDismiss={dismissOne} onNavigate={navigate} />
                  ))}
                </div>
              </div>
            )}

            {/* Informativos — card neutro */}
            {otherNotifs.length > 0 && (
              <div className="rounded-xl bg-muted/80 overflow-hidden">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-3 pt-2.5 pb-1">
                  Informativo
                </p>
                <div className="pb-1 max-h-52 overflow-y-auto">
                  {otherNotifs.map(notif => (
                    <NotifItem key={notif.id} notif={notif} onDismiss={dismissOne} onNavigate={navigate} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  );

};

const NotifItem = ({ notif, onDismiss, onNavigate }: { notif: Notification; onDismiss: (id: string) => void; onNavigate: (path: string) => void }) => {
  const Icon = notif.icon;
  const colorClass =
    notif.type === 'warning' ? 'text-warning bg-warning/10' :
      notif.type === 'success' ? 'text-income bg-income/10' :
        'text-primary bg-primary/10';

  return (
    <div className="p-3 border-b last:border-0 hover:bg-muted/30 transition-colors">
      <div className="flex items-start gap-3">
        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${colorClass}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">{notif.title}</p>
          <p className="text-xs text-muted-foreground">{notif.description}</p>
          {notif.action && (
            <button
              onClick={() => onNavigate(notif.action!.path)}
              className="text-xs text-primary hover:underline mt-1"
            >
              {notif.action.label} →
            </button>
          )}
        </div>
        <button
          onClick={() => onDismiss(notif.id)}
          className="p-1 rounded hover:bg-secondary shrink-0"
          title="Dispensar"
          aria-label="Dispensar notificação"
        >
          <Check className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>
    </div>
  );
};
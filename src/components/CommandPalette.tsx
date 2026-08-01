import { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  Search, History, Sparkles, Command as CommandIcon,
  Wallet, Target, PieChart, Activity, CreditCard, PiggyBank,
  Calculator, Zap, Settings, LayoutDashboard,
  ArrowUpRight, LifeBuoy, LogOut, Download, Repeat,
  CalendarDays, ShieldCheck, ChevronRight, X
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/format';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface RecentItem {
  id: string;
  title: string;
  type: 'page' | 'transaction' | 'account';
  url: string;
  iconName: string;
  timestamp: number;
}

const TABS = [
  { id: 'all',          label: 'Tudo' },
  { id: 'transactions', label: 'Transações' },
  { id: 'accounts',     label: 'Contas' },
  { id: 'tools',        label: 'Ferramentas' },
  { id: 'commands',     label: 'Comandos' },
];

const TOOLS = [
  { title: 'Painel',        url: '/',             icon: LayoutDashboard, shortcut: 'g h' },
  { title: 'Calculadora',   url: '/calculator',   icon: Calculator,      shortcut: 'g c' },
  { title: 'Simulador',     url: '/simulator',    icon: Activity,        shortcut: 'g s' },
  { title: 'Metas',         url: '/goals',        icon: Target,          shortcut: 'g m' },
  { title: 'Reservas',      url: '/reserves',     icon: PiggyBank,       shortcut: 'g r' },
  { title: 'Calendário',    url: '/calendar',     icon: CalendarDays,    shortcut: 'g k' },
  { title: 'Configurações', url: '/settings',     icon: Settings,        shortcut: '⌘,' },
];

const COMMANDS = [
  { title: 'Configurações do Sistema', icon: Settings,    shortcut: '⌘,',  action: 'settings' },
  { title: 'Painel Admin',             icon: ShieldCheck, shortcut: 'g a', action: 'admin' },
  { title: 'Central de Ajuda',         icon: LifeBuoy,    shortcut: '?',   action: 'help' },
  { title: 'Encerrar Sessão',          icon: LogOut,      shortcut: '',    action: 'logout', danger: true },
];

export const CommandPalette = ({ open, onOpenChange }: Props) => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { allTransactions } = useTransactions();
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('cmd_recent');
    if (saved) { try { setRecentItems(JSON.parse(saved)); } catch {} }
  }, [open]);

  useEffect(() => {
    if (!open) { setSearch(''); setActiveTab('all'); setActiveIndex(0); }
    else { setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  const saveRecent = (item: Omit<RecentItem, 'timestamp'>) => {
    const next = [{ ...item, timestamp: Date.now() }, ...recentItems.filter(i => i.id !== item.id)].slice(0, 6);
    setRecentItems(next);
    localStorage.setItem('cmd_recent', JSON.stringify(next));
  };

  const filteredTxs = useMemo(() => {
    if (search.length < 2) return [];
    return allTransactions
      .filter((t: any) => t.description.toLowerCase().includes(search.toLowerCase()))
      .slice(0, 6);
  }, [search, allTransactions]);

  const filteredAccs = useMemo(() => {
    if (search.length < 1) return [];
    return accounts.filter(a => a.name.toLowerCase().includes(search.toLowerCase())).slice(0, 4);
  }, [search, accounts]);

  const filteredTools = useMemo(() => {
    if (search.length < 1) return TOOLS.slice(0, 5);
    return TOOLS.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));
  }, [search]);

  const go = (url: string, title: string, type: RecentItem['type']) => {
    saveRecent({ id: url, title, type, url, iconName: 'Box' });
    navigate(url);
    onOpenChange(false);
  };

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => i + 1); }
      if (e.key === 'ArrowUp')   { e.preventDefault(); setActiveIndex(i => Math.max(0, i - 1)); }
      if (e.key === 'Escape')    { onOpenChange(false); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open]);

  const showRecent  = !search && recentItems.length > 0 && (activeTab === 'all');
  const showTools   = activeTab === 'all' || activeTab === 'tools';
  const showTxs     = (activeTab === 'all' || activeTab === 'transactions') && filteredTxs.length > 0;
  const showAccs    = (activeTab === 'all' || activeTab === 'accounts') && filteredAccs.length > 0;
  const showCmds    = activeTab === 'all' || activeTab === 'commands';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 gap-0 max-w-[680px] w-[95vw] rounded-2xl overflow-hidden border border-border  bg-[hsl(var(--background))]"
        style={{ top: '12%', transform: 'translateX(-50%)', position: 'fixed', left: '50%', marginTop: 0 }}
      >
        {/* ── Search Input ─────────────────────────────────────────────── */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border/40">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={search}
            onChange={e => { setSearch(e.target.value); setActiveIndex(0); }}
            placeholder="Busca, executa um comando ou faz uma pergunta..."
            className="flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground/60 outline-none border border-border"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-xs font-bold shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            Ask AI
          </div>
        </div>

        {/* ── Tabs ─────────────────────────────────────────────────────── */}
        <div className="flex items-center gap-0 px-4 border-b border-border/40 overflow-x-auto no-scrollbar">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setActiveIndex(0); }}
              className={cn(
                'relative px-4 py-3 text-sm font-semibold transition-colors shrink-0',
                activeTab === tab.id
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              {activeTab === tab.id && (
                <motion.div
                  layoutId="tab-underline"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-t-full"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </button>
          ))}
        </div>

        {/* ── Results ──────────────────────────────────────────────────── */}
        <div className="overflow-y-auto max-h-[420px] py-2">

          {/* Recent */}
          {showRecent && (
            <Section label="Acessado Recentemente">
              {recentItems.map((item, i) => (
                <ResultRow
                  key={item.id}
                  icon={<History className="w-4 h-4" />}
                  title={item.title}
                  subtitle={item.type}
                  active={activeIndex === i}
                  onClick={() => go(item.url, item.title, item.type)}
                />
              ))}
            </Section>
          )}

          {/* Tools */}
          {showTools && filteredTools.length > 0 && (
            <Section label="Ferramentas e Páginas">
              {filteredTools.map((t, i) => {
                const offset = showRecent ? recentItems.length : 0;
                return (
                  <ResultRow
                    key={t.url}
                    icon={<t.icon className="w-4 h-4" />}
                    title={t.title}
                    shortcut={t.shortcut}
                    active={activeIndex === offset + i}
                    onClick={() => go(t.url, t.title, 'page')}
                  />
                );
              })}
            </Section>
          )}

          {/* Transactions */}
          {showTxs && (
            <Section label="Transações">
              {filteredTxs.map((tx: any, i) => {
                const offset = (showRecent ? recentItems.length : 0) + (showTools ? filteredTools.length : 0);
                return (
                  <ResultRow
                    key={tx.id}
                    icon={<span className="text-base leading-none">{tx.category?.icon || '📦'}</span>}
                    title={tx.description}
                    subtitle={`${new Date(tx.date).toLocaleDateString('pt-BR')} · ${tx.category?.name || 'Sem categoria'}`}
                    badge={
                      <span className={cn('text-xs font-bold tabular-nums', tx.type === 'income' ? 'text-emerald-500' : 'text-red-500')}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(Number(tx.amount))}
                      </span>
                    }
                    active={activeIndex === offset + i}
                    onClick={() => go('/transactions', tx.description, 'transaction')}
                  />
                );
              })}
            </Section>
          )}

          {/* Accounts */}
          {showAccs && (
            <Section label="Contas">
              {filteredAccs.map((a, i) => {
                const offset = (showRecent ? recentItems.length : 0) + (showTools ? filteredTools.length : 0) + (showTxs ? filteredTxs.length : 0);
                return (
                  <ResultRow
                    key={a.id}
                    icon={<Wallet className="w-4 h-4" />}
                    title={a.name}
                    badge={<span className="text-xs font-bold tabular-nums">{formatCurrency(Number(a.balance))}</span>}
                    active={activeIndex === offset + i}
                    onClick={() => go('/accounts', a.name, 'account')}
                  />
                );
              })}
            </Section>
          )}

          {/* Commands */}
          {showCmds && (
            <Section label="Comandos">
              {COMMANDS.map((cmd, i) => {
                const offset = (showRecent ? recentItems.length : 0) + (showTools ? filteredTools.length : 0) + (showTxs ? filteredTxs.length : 0) + (showAccs ? filteredAccs.length : 0);
                return (
                  <ResultRow
                    key={cmd.action}
                    icon={<cmd.icon className={cn('w-4 h-4', cmd.danger ? 'text-red-500' : '')} />}
                    title={cmd.title}
                    shortcut={cmd.shortcut}
                    danger={cmd.danger}
                    active={activeIndex === offset + i}
                    onClick={() => {
                      if (cmd.action === 'settings') go('/settings', cmd.title, 'page');
                      else if (cmd.action === 'admin') go('/admin', cmd.title, 'page');
                      else if (cmd.action === 'logout') { signOut(); onOpenChange(false); }
                      else onOpenChange(false);
                    }}
                  />
                );
              })}
            </Section>
          )}

          {/* Empty */}
          {search.length >= 2 && filteredTxs.length === 0 && filteredAccs.length === 0 && filteredTools.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-14 text-muted-foreground">
              <Search className="w-8 h-8 opacity-20" />
              <p className="text-sm">Nenhum resultado para "{search}"</p>
            </div>
          )}
        </div>

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-border/40 bg-muted/20">
          <div className="flex items-center gap-4 text-[11px] text-muted-foreground font-medium">
            <span className="flex items-center gap-1.5">
              <Kbd>↑↓</Kbd> Navegar
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>↵</Kbd> Selecionar
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>/</Kbd> Comandos
            </span>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-medium">
            <Kbd>esc</Kbd> Fechar
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// ── Sub-components ────────────────────────────────────────────────────────────

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-5 py-1.5 text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider">
        {label}
      </p>
      {children}
    </div>
  );
}

function ResultRow({
  icon, title, subtitle, shortcut, badge, active, danger, onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  shortcut?: string;
  badge?: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      onClick={onClick}
      animate={active ? { backgroundColor: 'hsl(var(--muted))' } : { backgroundColor: 'transparent' }}
      transition={{ duration: 0.1 }}
      className={cn(
        'w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors',
        'hover:bg-muted/60 group',
        danger && 'hover:bg-red-500/10'
      )}
    >
      {/* Icon */}
      <div className={cn(
        'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors',
        active ? 'bg-primary/15 text-primary' : 'bg-muted/60 text-muted-foreground',
        danger && 'text-red-500'
      )}>
        {icon}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-[14px] font-semibold truncate leading-tight',
          danger ? 'text-red-500' : 'text-foreground'
        )}>
          {title}
        </p>
        {subtitle && (
          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{subtitle}</p>
        )}
      </div>

      {/* Right side */}
      {badge && <div className="shrink-0">{badge}</div>}
      {shortcut && (
        <Kbd className="shrink-0 opacity-50 group-hover:opacity-100 transition-opacity">{shortcut}</Kbd>
      )}
      {active && !badge && !shortcut && (
        <ChevronRight className="w-4 h-4 text-muted-foreground/50 shrink-0" />
      )}
    </motion.button>
  );
}

function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd className={cn(
      'inline-flex items-center px-1.5 py-0.5 rounded-md border border-border bg-background',
      'text-[10px] font-mono font-semibold text-muted-foreground',
      className
    )}>
      {children}
    </kbd>
  );
}



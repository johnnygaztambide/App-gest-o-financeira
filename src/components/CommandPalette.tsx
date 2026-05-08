import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  Search, ArrowRight, History, Sparkles, Command as CommandIcon,
  Wallet, Target, PieChart, Activity, CreditCard, PiggyBank,
  Calculator, Zap, Settings, HelpCircle, LayoutDashboard,
  Users, ScrollText, Calendar, PartyPopper, Trophy, Globe,
  ArrowUpRight, LifeBuoy, Hash, MessageSquare, LogOut
} from 'lucide-react';
import {
  CommandDialog, CommandEmpty, CommandGroup,
  CommandInput, CommandItem, CommandList, CommandSeparator
} from '@/components/ui/command';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useCategories } from '@/shared/hooks/useCategories';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useCards } from '@/features/cards/hooks/useCards';
import { useGoals } from '@/features/goals/hooks/useGoals';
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
  icon: any;
  timestamp: number;
}

const TABS = [
  { id: 'all', label: 'Tudo', icon: Globe },
  { id: 'transactions', label: 'Transações', icon: Activity },
  { id: 'accounts', label: 'Contas', icon: Wallet },
  { id: 'tools', label: 'Ferramentas', icon: Zap },
  { id: 'commands', label: 'Comandos', icon: CommandIcon },
];

export const CommandPalette = ({ open, onOpenChange }: Props) => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { allTransactions } = useTransactions();
  const { categories } = useCategories();
  const { accounts } = useAccounts();
  const { cards } = useCards();
  const { goals } = useGoals();
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);

  // Load recent items
  useEffect(() => {
    const saved = localStorage.getItem('search_recent_items');
    if (saved) {
      try {
        setRecentItems(JSON.parse(saved));
      } catch (e) {
        console.error("Error parsing recent items", e);
      }
    }
  }, [open]);

  const saveRecent = (item: Omit<RecentItem, 'timestamp'>) => {
    const newItem = { ...item, timestamp: Date.now() };
    const updated = [newItem, ...recentItems.filter(i => i.id !== item.id)].slice(0, 5);
    setRecentItems(updated);
    localStorage.setItem('search_recent_items', JSON.stringify(updated));
  };

  useEffect(() => {
    if (!open) {
      setSearch('');
      setActiveTab('all');
    }
  }, [open]);

  // Filtering Logic
  const filteredTxs = useMemo(() => {
    if (search.length < 2) return [];
    return allTransactions
      .filter((t: any) => t.description.toLowerCase().includes(search.toLowerCase()))
      .slice(0, 8);
  }, [search, allTransactions]);

  const filteredCats = useMemo(() => {
    if (search.length < 1) return [];
    return categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5);
  }, [search, categories]);

  const filteredAccs = useMemo(() => {
    if (search.length < 1) return [];
    return accounts.filter(a => a.name.toLowerCase().includes(search.toLowerCase())).slice(0, 5);
  }, [search, accounts]);

  const tools = useMemo(() => [
    { title: 'Calculadora', url: '/calculator', icon: Calculator, category: 'util' },
    { title: 'Simulador', url: '/simulator', icon: Activity, category: 'util' },
    { title: 'Metas', url: '/goals', icon: Target, category: 'plan' },
    { title: 'Reservas', url: '/reserves', icon: PiggyBank, category: 'plan' },
    { title: 'Calendário', url: '/calendar', icon: Calendar, category: 'analysis' },
    { title: 'Eventos', url: '/events', icon: PartyPopper, category: 'plan' },
    { title: 'Dívidas', url: '/debts', icon: Activity, category: 'analysis' },
    { title: 'Hábitos', url: '/habits', icon: Trophy, category: 'plan' },
  ], []);

  const filteredTools = useMemo(() => {
    if (search.length < 1) return tools.slice(0, 4);
    return tools.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));
  }, [search, tools]);

  const handleSelect = (url: string, title: string, type: RecentItem['type'], icon: any) => {
    saveRecent({ id: url, title, type, url, icon: icon.name || 'Box' });
    navigate(url);
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <div className="flex flex-col h-full bg-background/80 backdrop-blur-xl border-none">
        {/* Premium Header / Ask AI Section */}
        <div className="p-4 border-b border-border/40 bg-muted/30">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-foreground">Ask AI</h3>
              <p className="text-[11px] text-muted-foreground">Busque transações ou execute comandos em linguagem natural.</p>
            </div>
            <div className="px-2 py-1 rounded-md bg-background border text-[10px] font-medium text-muted-foreground uppercase tracking-widest">
              Beta
            </div>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0",
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <CommandInput
          placeholder="Busque por qualquer coisa... (transações, ferramentas, comandos)"
          className="h-14 border-none focus:ring-0 text-base"
          value={search}
          onValueChange={setSearch}
        />

        <CommandList className="max-h-[450px] p-2 no-scrollbar">
          <CommandEmpty className="py-12 flex flex-col items-center gap-3 text-muted-foreground">
            <Search className="w-8 h-8 opacity-20" />
            <p className="text-sm">Nenhum resultado encontrado para "{search}"</p>
          </CommandEmpty>

          {/* Recent Items Section */}
          {!search && recentItems.length > 0 && activeTab === 'all' && (
            <CommandGroup heading="Acessado Recentemente">
              {recentItems.map((item) => (
                <CommandItem
                  key={item.id}
                  onSelect={() => navigate(item.url)}
                  className="flex items-center gap-3 py-3 rounded-xl cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                    <History className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-[10px] text-muted-foreground capitalize">{item.type}</p>
                  </div>
                  <ArrowUpRight className="w-3 h-3 text-muted-foreground/50" />
                </CommandItem>
              ))}
              <CommandSeparator className="my-2" />
            </CommandGroup>
          )}

          {/* Result Sections */}
          {(activeTab === 'all' || activeTab === 'tools') && (
            <CommandGroup heading="Ferramentas e Páginas">
              {filteredTools.map(t => (
                <CommandItem
                  key={t.url}
                  onSelect={() => handleSelect(t.url, t.title, 'page', t.icon)}
                  className="flex items-center gap-3 py-3 rounded-xl cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <t.icon className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium">{t.title}</span>
                  <span className="ml-auto text-[10px] opacity-40 uppercase font-bold tracking-tighter">Abrir</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {(activeTab === 'all' || activeTab === 'transactions') && filteredTxs.length > 0 && (
            <CommandGroup heading="Transações Recentes">
              {filteredTxs.map((tx: any) => (
                <CommandItem
                  key={tx.id}
                  onSelect={() => handleSelect('/transactions', tx.description, 'transaction', Activity)}
                  className="flex items-center justify-between py-3 rounded-xl cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-lg">
                      {tx.category?.icon || '📦'}
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{tx.description}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString('pt-BR')} • {tx.category?.name}
                      </span>
                    </div>
                  </div>
                  <span className={cn("text-xs font-bold font-mono", tx.type === 'income' ? 'text-income' : 'text-expense')}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(Number(tx.amount))}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {(activeTab === 'all' || activeTab === 'accounts') && filteredAccs.length > 0 && (
            <CommandGroup heading="Contas">
              {filteredAccs.map(a => (
                <CommandItem
                  key={a.id}
                  onSelect={() => handleSelect('/accounts', a.name, 'account', Wallet)}
                  className="flex items-center gap-3 py-3 rounded-xl cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-lg">
                    {a.icon}
                  </div>
                  <div className="flex flex-col flex-1">
                    <span className="text-sm font-medium">{a.name}</span>
                    <span className="text-[10px] text-muted-foreground">Saldo disponível</span>
                  </div>
                  <span className="text-xs font-bold font-mono">
                    {formatCurrency(Number(a.balance))}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {(activeTab === 'all' || activeTab === 'commands') && (
            <CommandGroup heading="Comandos Rápidos">
              <CommandItem className="flex items-center gap-3 py-3 rounded-xl" onSelect={() => handleSelect('/settings', 'Configurações', 'page', Settings)}>
                <Settings className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Configurações do Sistema</span>
                <CommandShortcut>⌘S</CommandShortcut>
              </CommandItem>
              <CommandItem className="flex items-center gap-3 py-3 rounded-xl">
                <LifeBuoy className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Central de Ajuda</span>
              </CommandItem>
              <CommandItem className="flex items-center gap-3 py-3 rounded-xl" onSelect={signOut}>
                <LogOut className="w-4 h-4 text-red-500/70" />
                <span className="text-sm text-red-500/70">Encerrar Sessão</span>
              </CommandItem>
            </CommandGroup>
          )}
        </CommandList>

        {/* Premium Footer */}
        <div className="p-3 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground font-medium uppercase tracking-wider bg-muted/20">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-background border border-border/50 text-foreground">↑↓</span>
              Navegar
            </div>
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-background border border-border/50 text-foreground">ENTER</span>
              Selecionar
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 rounded bg-background border border-border/50 text-foreground">ESC</span>
            Fechar
          </div>
        </div>
      </div>
    </CommandDialog>
  );
};

const CommandShortcut = ({ children }: { children: React.ReactNode }) => (
  <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
    {children}
  </kbd>
);

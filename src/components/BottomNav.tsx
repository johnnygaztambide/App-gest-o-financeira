import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home, CreditCard, ArrowLeftRight, BarChart3, Plus, Wallet, Menu,
  Target, Calculator, PieChart, Bell, ArrowDownUp, PiggyBank,
  Calendar, TrendingDown, TrendingUp, Scale, CheckCircle2, Sparkles, Users,
  Newspaper, Settings, User, Zap, ListChecks
} from 'lucide-react';
import { useState } from 'react';
import { AddTransactionSheet } from '../features/transactions/components/AddTransactionSheet';
import { ResponsiveSheet } from './ui/responsive-sheet';

const tabs = [
  { path: '/', icon: Home, label: 'Início' },
  { path: '/accounts', icon: Wallet, label: 'Contas' },
  { path: '/add', icon: Plus, label: 'Novo', isAction: true },
  { path: '/transactions', icon: ArrowLeftRight, label: 'Transações' },
  { path: '/more', icon: Menu, label: 'Menu', isMenu: true },
];

const menuGroups = [
  {
    title: 'Financeiro',
    items: [
      { path: '/stats', icon: BarChart3, label: 'Estatísticas' },
      { path: '/budgets', icon: PieChart, label: 'Orçamentos' },
      { path: '/goals', icon: Target, label: 'Metas' },
      { path: '/cards', icon: CreditCard, label: 'Cartões' },
      { path: '/investments', icon: TrendingUp, label: 'Investimentos' },
    ]
  },
  {
    title: 'Planejamento',
    items: [
      { path: '/calendar', icon: Calendar, label: 'Calendário' },
      { path: '/reserves', icon: PiggyBank, label: 'Reservas' },
      { path: '/debts', icon: TrendingDown, label: 'Dívidas' },
      { path: '/subscriptions', icon: ArrowDownUp, label: 'Assinaturas' },
      { path: '/recurring', icon: ArrowDownUp, label: 'Recorrentes' },
    ]
  },
  {
    title: 'Ferramentas',
    items: [
      { path: '/cashflow', icon: ArrowLeftRight, label: 'Fluxo de Caixa' },
      { path: '/spending-plan', icon: PieChart, label: 'Plano Gastos' },
      { path: '/comparison', icon: Scale, label: 'Comparativo' },
      { path: '/simulator', icon: Calculator, label: 'Simuladores' },
      { path: '/alerts', icon: Bell, label: 'Alertas' },
      { path: '/split', icon: Users, label: 'Divisão' },
      { path: '/events', icon: Sparkles, label: 'Eventos' },
    ]
  },
  {
    title: 'Conta',
    items: [
      { path: '/settings', icon: Settings, label: 'Configurações' },
      { path: '/profile', icon: User, label: 'Perfil' },
    ]
  }
];

export const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showAdd, setShowAdd] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="flex items-center justify-between px-2 h-16 max-w-lg mx-auto">
          {tabs.map((tab) => {
          const isActive = tab.path === '/'
            ? location.pathname === '/'
            : location.pathname.startsWith(tab.path);
            const Icon = tab.icon;

            if (tab.isAction) {
              return (
                <button
                  key={tab.path}
                  onClick={() => setShowAdd(true)}
                  aria-label="Adicionar transação"
                  className="relative -mt-6"
                >
                  <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center   active:scale-95 transition-transform">
                    <Plus className="w-8 h-8 text-primary-foreground" />
                  </div>
                </button>
              );
            }

            if (tab.isMenu) {
              return (
                <button
                  key={tab.path}
                  onClick={() => setShowMenu(true)}
                  aria-label={tab.label}
                  className="flex-1 flex flex-col items-center gap-1 relative py-1"
                >
                  <Icon className="w-5 h-5 text-muted-foreground" />
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {tab.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                aria-label={tab.label}
                className="flex-1 flex flex-col items-center gap-1 relative py-1"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute -top-[16px] left-1/2 -translate-x-1/2 w-8 h-1 rounded-b-full bg-primary"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
                <motion.div
                  animate={isActive ? { scale: 1.15, y: -1 } : { scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                >
                  <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                </motion.div>
                <motion.span
                  animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0.6, y: 1 }}
                  transition={{ duration: 0.2 }}
                  className={`text-[10px] font-bold transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground'}`}
                >
                  {tab.label}
                </motion.span>
              </button>
            );
          })}
        </div>
      </nav>

      <AddTransactionSheet open={showAdd} onOpenChange={setShowAdd} />

      <ResponsiveSheet open={showMenu} onOpenChange={setShowMenu} title="Menu">
        <div className="grid grid-cols-1 gap-6 pb-6 pt-2">
          {menuGroups.map((group) => (
            <div key={group.title} className="space-y-3">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider px-2">{group.title}</h3>
              <div className="grid grid-cols-4 gap-2">
                {group.items.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.path}
                      onClick={() => { navigate(item.path); setShowMenu(false); }}
                      className="flex flex-col items-center gap-1.5 p-3 rounded-2xl bg-secondary/50 hover:bg-secondary transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center border border-border/50">
                        <ItemIcon className="w-5 h-5 text-primary" />
                      </div>
                      <span className="text-[10px] font-semibold text-center leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ResponsiveSheet>
    </>
  );
};


import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, CreditCard, ArrowLeftRight, BarChart3, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { AddTransactionSheet } from './AddTransactionSheet';

const tabs = [
  { path: '/', icon: Home, label: 'Início' },
  { path: '/accounts', icon: Wallet, label: 'Contas' },
  { path: '/add', icon: Plus, label: 'Novo', isAction: true },
  { path: '/transactions', icon: ArrowLeftRight, label: 'Extrato' },
  { path: '/stats', icon: BarChart3, label: 'Stats' },
];

export const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showAdd, setShowAdd] = useState(false);

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl border-t border-border safe-bottom md:hidden">
        <div className="flex items-center justify-around px-2 h-16 max-w-lg mx-auto">
          {tabs.map((tab) => {
            const isActive = location.pathname === tab.path;
            const Icon = tab.icon;

            if (tab.isAction) {
              return (
                <button
                  key={tab.path}
                  onClick={() => setShowAdd(true)}
                  aria-label="Adicionar transação"
                  className="relative -mt-6"
                >
                  <div className="w-14 h-14 rounded-full gradient-primary flex items-center justify-center shadow-lg shadow-primary/30">
                    <Plus className="w-7 h-7 text-primary-foreground" />
                  </div>
                </button>
              );
            }

            return (
              <button
                key={tab.path}
                onClick={() => navigate(tab.path)}
                aria-label={tab.label}
                className="flex flex-col items-center gap-0.5 py-2 px-3 relative"
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute -top-px left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <span className={`text-[10px] font-medium transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <AddTransactionSheet open={showAdd} onOpenChange={setShowAdd} />
    </>
  );
};

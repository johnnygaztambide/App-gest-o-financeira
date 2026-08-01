import React, { useState } from 'react';
import { IconDock } from '@/components/layout/IconDock';
import { TopBar } from '@/components/layout/TopBar';
import { CommandPalette } from '@/components/CommandPalette';
import { FinanceProvider } from '@/contexts/FinanceContext';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';

interface AdminLayoutProps {
  children: React.ReactNode;
  title?: string; // Mantido para compatibilidade, mas o TopBar já resolve títulos pela rota
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [cmdOpen, setCmdOpen] = useState(false);
  const location = useLocation();

  return (
    <FinanceProvider>
      <div className="flex h-svh bg-background overflow-hidden w-full">
        {/* ── Icon Dock (sidebar fixa de ícones global) ── */}
        <IconDock />

        {/* ── Área principal ── */}
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar cmdOpen={cmdOpen} onCmdOpenChange={setCmdOpen} />

          <div className="flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0,  filter: 'blur(0px)' }}
                exit={{    opacity: 0, y: -6,  filter: 'blur(1px)' }}
                transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
                className="p-6 max-w-[1600px] mx-auto w-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
      </div>
    </FinanceProvider>
  );
};

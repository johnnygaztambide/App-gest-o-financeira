import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { BottomNav } from '@/components/BottomNav';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { CommandPalette } from '@/components/CommandPalette';

interface MobileLayoutProps {
  children: ReactNode;
  isOffline: boolean;
  showShortcuts: boolean;
  setShowShortcuts: (show: boolean) => void;
  cmdOpen: boolean;
  setCmdOpen: (open: boolean) => void;
}

/**
 * Layout isolado para MOBILE (< 768px)
 * - Smartphones em portrait e landscape
 * - Bottom navigation
 * - Sem sidebar
 * - Gestos touch otimizados
 */
export const MobileLayout = ({
  children,
  isOffline,
  showShortcuts,
  setShowShortcuts,
  cmdOpen,
  setCmdOpen,
}: MobileLayoutProps) => {
  const location = useLocation();

  const offlineBanner = isOffline ? (
    <div className="shrink-0 bg-warning/10 text-warning border-b border-warning/20 px-4 py-2 text-xs font-medium flex items-center gap-2 justify-center">
      <WifiOff className="w-3.5 h-3.5" /> Você está offline
    </div>
  ) : null;

  return (
    <div className="flex flex-col h-svh bg-background overflow-hidden">
      {offlineBanner}
      
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, x: 12, filter: 'blur(2px)' }}
            animate={{ opacity: 1, x: 0,  filter: 'blur(0px)' }}
            exit={{    opacity: 0, x: -8,  filter: 'blur(1px)' }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="min-h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>

      <BottomNav />
      
      <KeyboardShortcutsModal open={showShortcuts} onOpenChange={setShowShortcuts} />
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
};

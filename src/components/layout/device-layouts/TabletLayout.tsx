import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '../AppSidebar';
import { TopBar } from '../TopBar';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { CommandPalette } from '@/components/CommandPalette';

interface TabletLayoutProps {
  children: ReactNode;
  isOffline: boolean;
  showShortcuts: boolean;
  setShowShortcuts: (show: boolean) => void;
  cmdOpen: boolean;
  setCmdOpen: (open: boolean) => void;
  scrolled: boolean;
  scrollRef: React.RefObject<HTMLDivElement>;
  handleScroll: () => void;
}

/**
 * Layout isolado para TABLET (768px - 1023px)
 * - iPads, tablets Android
 * - Sidebar colapsável
 * - TopBar compacta
 * - Otimizado para touch
 * - Grid adaptativo (2 colunas)
 */
export const TabletLayout = ({
  children,
  isOffline,
  showShortcuts,
  setShowShortcuts,
  cmdOpen,
  setCmdOpen,
  scrolled,
  scrollRef,
  handleScroll,
}: TabletLayoutProps) => {
  const location = useLocation();

  const offlineBanner = isOffline ? (
    <div className="shrink-0 bg-warning/10 text-warning border-b border-warning/20 px-4 py-2 text-xs font-medium flex items-center gap-2 justify-center">
      <WifiOff className="w-3.5 h-3.5" /> Você está offline
    </div>
  ) : null;

  return (
    <SidebarProvider defaultOpen={false}>
      <AppSidebar onSearchOpen={() => setCmdOpen(true)} />

      <SidebarInset className="!min-h-0 h-svh overflow-hidden flex flex-col">
        {offlineBanner}

        <TopBar
          cmdOpen={cmdOpen}
          onCmdOpenChange={setCmdOpen}
          scrolled={scrolled}
        />

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overscroll-contain"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0,  filter: 'blur(0px)' }}
              exit={{    opacity: 0, y: -6,  filter: 'blur(1px)' }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              className="p-4 max-w-5xl mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </SidebarInset>

      <KeyboardShortcutsModal open={showShortcuts} onOpenChange={setShowShortcuts} />
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </SidebarProvider>
  );
};

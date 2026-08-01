import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { WifiOff } from 'lucide-react';
import { IconDock } from '../IconDock';
import { TopBar } from '../TopBar';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { CommandPalette } from '@/components/CommandPalette';

interface DesktopLayoutProps {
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
 * Layout isolado para DESKTOP (1440px - 2559px)
 * - IconDock fixa à esquerda (64px)
 * - TopBar full-width com pill navigation
 * - Conteúdo scrollável com max-width
 */
export const DesktopLayout = ({
  children,
  isOffline,
  showShortcuts,
  setShowShortcuts,
  cmdOpen,
  setCmdOpen,
  scrolled,
  scrollRef,
  handleScroll,
}: DesktopLayoutProps) => {
  const location = useLocation();

  const offlineBanner = isOffline ? (
    <div className="shrink-0 bg-warning/10 text-warning border-b border-warning/20 px-4 py-2 text-xs font-medium flex items-center gap-2 justify-center">
      <WifiOff className="w-3.5 h-3.5" /> Você está offline — alguns dados podem estar desatualizados
    </div>
  ) : null;

  return (
    <div className="flex h-svh bg-background overflow-hidden">
      {/* ── Icon Dock (sidebar fixa de ícones) ── */}
      <IconDock />

      {/* ── Área principal ── */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {offlineBanner}

        <TopBar
          cmdOpen={cmdOpen}
          onCmdOpenChange={setCmdOpen}
          scrolled={scrolled}
          onSearchClick={() => setCmdOpen(true)}
        />

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0,  filter: 'blur(0px)' }}
              exit={{    opacity: 0, y: -6,  filter: 'blur(1px)' }}
              transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
              className="p-6 max-w-[1600px] mx-auto"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <KeyboardShortcutsModal open={showShortcuts} onOpenChange={setShowShortcuts} />
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </div>
  );
};

import { ReactNode, useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { TopBar } from './TopBar';
import { BottomNav } from '@/components/BottomNav';
import { WifiOff } from 'lucide-react';
import { KeyboardShortcutsModal } from '@/components/KeyboardShortcutsModal';
import { CommandPalette } from '@/components/CommandPalette';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useNavigate } from 'react-router-dom';

interface Props {
  children: ReactNode;
}

export const ResponsiveLayout = ({ children }: Props) => {
  const isMobile = useIsMobile();
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const navigate = useNavigate();

  useKeyboardShortcuts({
    onNavigate: (path) => navigate(path),
    onShowHelp: () => setShowShortcuts(true),
    onEscape: () => { setShowShortcuts(false); setCmdOpen(false); },
    onSearch: () => setCmdOpen(true),
  });

  // Global Cmd+K / Ctrl+K to open command palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  const offlineBanner = isOffline ? (
    <div className="bg-warning/10 text-warning border-b border-warning/20 px-4 py-2 text-xs font-medium flex items-center gap-2 justify-center">
      <WifiOff className="w-3.5 h-3.5" /> Você está offline — alguns dados podem estar desatualizados
    </div>
  ) : null;

  if (isMobile) {
    return (
      <div className="min-h-screen bg-background">
        {offlineBanner}
        <div className="mobile-page-container">
          {children}
        </div>
        <BottomNav />
        <KeyboardShortcutsModal open={showShortcuts} onOpenChange={setShowShortcuts} />
        <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar onSearchOpen={() => setCmdOpen(true)} />
      <SidebarInset>
        <main className="flex-1 overflow-auto bg-background h-full w-full">
          {offlineBanner}
          <TopBar cmdOpen={cmdOpen} onCmdOpenChange={setCmdOpen} />
          <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-700">
            {children}
          </div>
        </main>
      </SidebarInset>
      <KeyboardShortcutsModal open={showShortcuts} onOpenChange={setShowShortcuts} />
      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} />
    </SidebarProvider>
  );
};

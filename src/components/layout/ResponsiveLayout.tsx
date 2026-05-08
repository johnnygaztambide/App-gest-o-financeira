import { ReactNode, useState, useEffect, useRef, useCallback } from 'react';
import { useDeviceType } from '@/shared/hooks/useDeviceType';
import { useOnlineStatus } from '@/shared/hooks/useOnlineStatus';
import { useKeyboardShortcuts } from '@/shared/hooks/useKeyboardShortcuts';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MobileLayout,
  TabletLayout,
  NotebookLayout,
  DesktopLayout,
  UltrawideLayout,
} from './device-layouts';

interface Props {
  children: ReactNode;
}

/**
 * ResponsiveLayout - Orquestrador de Layouts por Dispositivo
 * 
 * Este componente detecta o tipo de dispositivo e renderiza o layout apropriado.
 * Cada layout é COMPLETAMENTE ISOLADO - não há código compartilhado entre eles.
 * 
 * Dispositivos suportados:
 * - Mobile: < 768px (smartphones)
 * - Tablet: 768px - 1023px (tablets)
 * - Notebook: 1024px - 1439px (laptops)
 * - Desktop: 1440px - 2559px (monitores 24"-27")
 * - Ultrawide: >= 2560px (monitores 32"+, ultrawide)
 */
export const ResponsiveLayout = ({ children }: Props) => {
  const device = useDeviceType();
  const { isOffline } = useOnlineStatus();
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcuts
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

  // Scroll-aware TopBar shadow
  const handleScroll = useCallback(() => {
    setScrolled((scrollRef.current?.scrollTop ?? 0) > 8);
  }, []);

  // Reset scroll position on route change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    setScrolled(false);
  }, [location.pathname]);

  // Props compartilhadas entre layouts
  const layoutProps = {
    children,
    isOffline,
    showShortcuts,
    setShowShortcuts,
    cmdOpen,
    setCmdOpen,
    scrolled,
    scrollRef,
    handleScroll,
  };

  // Renderiza o layout apropriado baseado no tipo de dispositivo
  switch (device.type) {
    case 'mobile':
      return <MobileLayout {...layoutProps} />;
    
    case 'tablet':
      return <TabletLayout {...layoutProps} />;
    
    case 'notebook':
      return <NotebookLayout {...layoutProps} />;
    
    case 'desktop':
      return <DesktopLayout {...layoutProps} />;
    
    case 'ultrawide':
      return <UltrawideLayout {...layoutProps} />;
    
    default:
      // Fallback para desktop se algo der errado
      return <DesktopLayout {...layoutProps} />;
  }
};

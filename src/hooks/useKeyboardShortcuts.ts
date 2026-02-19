import { useEffect, useRef } from 'react';

interface ShortcutConfig {
  onNewTransaction?: () => void;
  onSearch?: () => void;
  onEscape?: () => void;
  onNavigate?: (path: string) => void;
  onShowHelp?: () => void;
}

export function useKeyboardShortcuts({ onNewTransaction, onSearch, onEscape, onNavigate, onShowHelp }: ShortcutConfig) {
  const pendingG = useRef(false);
  const gTimeout = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) {
        if (e.key === 'Escape' && onEscape) {
          onEscape();
          e.preventDefault();
        }
        return;
      }

      // G + key navigation
      if (pendingG.current) {
        pendingG.current = false;
        clearTimeout(gTimeout.current);
        const navMap: Record<string, string> = {
          d: '/', t: '/transactions', b: '/budgets', s: '/stats', c: '/calendar', r: '/recurring',
        };
        const path = navMap[e.key.toLowerCase()];
        if (path && onNavigate) {
          e.preventDefault();
          onNavigate(path);
          return;
        }
      }

      if (e.key === 'g' || e.key === 'G') {
        if (!e.ctrlKey && !e.metaKey) {
          pendingG.current = true;
          gTimeout.current = setTimeout(() => { pendingG.current = false; }, 1000);
          return;
        }
      }

      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        onNewTransaction?.();
      } else if ((e.key === '?' || e.key === '/') && !e.ctrlKey) {
        e.preventDefault();
        onShowHelp?.();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onEscape?.();
      }
    };

    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      clearTimeout(gTimeout.current);
    };
  }, [onNewTransaction, onSearch, onEscape, onNavigate, onShowHelp]);
}

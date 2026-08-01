import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

const STORAGE_KEY = 'tyrion_pro_mode';

/**
 * useProMode — Toggle do Modo Pro.
 * Usa localStorage como storage primário (sem depender de coluna `settings`
 * que pode não existir no schema atual do Supabase).
 * Quando a coluna `settings` for adicionada ao schema, migrar para Supabase.
 */
export function useProMode() {
  const { user } = useAuth();

  const storageKey = user ? `${STORAGE_KEY}_${user.id}` : STORAGE_KEY;

  const [isProMode, setIsProMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  });

  // Sync across tabs
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === storageKey) {
        setIsProMode(e.newValue === 'true');
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [storageKey]);

  const toggleProMode = () => {
    setIsProMode(prev => {
      const next = !prev;
      try {
        localStorage.setItem(storageKey, String(next));
      } catch {}
      return next;
    });
  };

  return { isProMode, toggleProMode, isLoading: false };
}

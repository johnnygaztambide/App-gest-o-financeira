import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';

export interface Badge {
  id: string;
  name: string;
  description: string;
  emoji: string;
  requirement: number; // semanas consecutivas necessárias
  unlocked: boolean;
  unlockedAt?: string;
}

export const BADGE_DEFINITIONS: Omit<Badge, 'unlocked' | 'unlockedAt'>[] = [
  { id: 'first_week',   name: 'Primeira Semana',  description: 'Cumpriu 1 semana seguida',    emoji: '🌱', requirement: 1   },
  { id: 'one_month',    name: 'Um Mês Seguido',   description: 'Cumpriu 4 semanas seguidas',  emoji: '🔥', requirement: 4   },
  { id: 'three_months', name: 'Três Meses',        description: 'Cumpriu 12 semanas seguidas', emoji: '💪', requirement: 12  },
  { id: 'six_months',   name: 'Seis Meses',        description: 'Cumpriu 24 semanas seguidas', emoji: '⭐', requirement: 24  },
  { id: 'one_year',     name: 'Um Ano',            description: 'Cumpriu 52 semanas seguidas', emoji: '🏆', requirement: 52  },
  { id: 'master',       name: 'Mestre Absoluto',   description: 'Cumpriu 104 semanas seguidas',emoji: '👑', requirement: 104 },
];

const STORAGE_KEY = 'tyrion_habit_badges';

/**
 * useHabitBadges — Badges de hábitos financeiros.
 * Usa localStorage como storage (sem depender de coluna `settings` no Supabase).
 * Quando a coluna for adicionada ao schema, migrar para Supabase.
 */
export function useHabitBadges(currentStreak: number = 0) {
  const { user } = useAuth();
  const storageKey = user ? `${STORAGE_KEY}_${user.id}` : STORAGE_KEY;

  const [unlockedBadges, setUnlockedBadges] = useState<{ id: string; unlocked_at: string }[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const unlockBadge = (badgeId: string) => {
    setUnlockedBadges(prev => {
      if (prev.some(b => b.id === badgeId)) return prev;
      const next = [...prev, { id: badgeId, unlocked_at: new Date().toISOString() }];
      try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const badges: Badge[] = BADGE_DEFINITIONS.map(def => {
    const unlocked = unlockedBadges.find(b => b.id === def.id);
    return {
      ...def,
      unlocked: !!unlocked || currentStreak >= def.requirement,
      unlockedAt: unlocked?.unlocked_at,
    };
  });

  const checkAndUnlock = (streak: number) => {
    BADGE_DEFINITIONS.forEach(def => {
      if (streak >= def.requirement && !unlockedBadges.some(b => b.id === def.id)) {
        unlockBadge(def.id);
      }
    });
  };

  return { badges, checkAndUnlock, unlockBadge };
}

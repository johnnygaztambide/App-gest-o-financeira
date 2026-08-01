import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface DetectedSubscription {
  name: string;
  amount: number;
  frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  occurrences: number;
  lastDate: string;
  confidence: 'high' | 'medium';
}

function detectFrequency(intervals: number[]): { frequency: DetectedSubscription['frequency']; confidence: DetectedSubscription['confidence'] } | null {
  if (intervals.length === 0) return null;
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((a, b) => a + Math.abs(b - avg), 0) / intervals.length;
  const isConsistent = variance < avg * 0.3; // 30% tolerance

  if (avg >= 6 && avg <= 8) return { frequency: 'weekly', confidence: isConsistent ? 'high' : 'medium' };
  if (avg >= 20 && avg <= 40) return { frequency: 'monthly', confidence: isConsistent ? 'high' : 'medium' };
  if (avg >= 85 && avg <= 95) return { frequency: 'quarterly', confidence: isConsistent ? 'high' : 'medium' };
  if (avg >= 350 && avg <= 380) return { frequency: 'yearly', confidence: isConsistent ? 'high' : 'medium' };
  return null;
}

export function useSubscriptionDetection(existingSubscriptionNames: string[] = []) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['subscription-detection', user?.id],
    queryFn: async (): Promise<DetectedSubscription[]> => {
      if (!user) return [];

      // Buscar transações de despesa dos últimos 13 meses
      const since = new Date();
      since.setMonth(since.getMonth() - 13);

      const { data: transactions, error } = await supabase
        .from('transactions')
        .select('description, amount, date')
        .eq('user_id', user.id)
        .eq('type', 'expense')
        .gte('date', since.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (error || !transactions) return [];

      // Agrupar por descrição normalizada
      const groups = new Map<string, { amount: number; date: string }[]>();
      for (const tx of transactions) {
        const key = tx.description.toLowerCase().trim();
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push({ amount: Number(tx.amount), date: tx.date });
      }

      const suggestions: DetectedSubscription[] = [];

      for (const [name, entries] of groups.entries()) {
        if (entries.length < 2) continue;

        // Verificar se já está cadastrado como assinatura
        const alreadyExists = existingSubscriptionNames.some(
          s => s.toLowerCase().trim() === name
        );
        if (alreadyExists) continue;

        // Calcular intervalos em dias entre ocorrências
        const sorted = [...entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const intervals: number[] = [];
        for (let i = 1; i < sorted.length; i++) {
          const diff = (new Date(sorted[i].date).getTime() - new Date(sorted[i - 1].date).getTime()) / (1000 * 60 * 60 * 24);
          intervals.push(diff);
        }

        const detected = detectFrequency(intervals);
        if (!detected) continue;

        // Valor médio
        const avgAmount = entries.reduce((s, e) => s + e.amount, 0) / entries.length;

        suggestions.push({
          name: entries[0] ? name.charAt(0).toUpperCase() + name.slice(1) : name,
          amount: Math.round(avgAmount * 100) / 100,
          frequency: detected.frequency,
          occurrences: entries.length,
          lastDate: sorted[sorted.length - 1].date,
          confidence: detected.confidence,
        });
      }

      // Ordenar por confiança e número de ocorrências
      return suggestions
        .sort((a, b) => {
          if (a.confidence !== b.confidence) return a.confidence === 'high' ? -1 : 1;
          return b.occurrences - a.occurrences;
        })
        .slice(0, 10); // máximo 10 sugestões
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
}

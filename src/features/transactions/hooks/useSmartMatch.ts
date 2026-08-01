import { useMemo } from 'react';

export type MatchStatus = 'pending' | 'matched' | 'unmatched' | 'ignored';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  type: 'income' | 'expense';
  paid?: boolean;
  [key: string]: any;
}

export interface MatchResult {
  manualTx: Transaction;
  autoTx: Transaction;
  score: number; // 0-100
  reason: string;
}

// ─── Similarity helpers ───────────────────────────────────────────────────────

function daysDiff(a: string, b: string): number {
  return Math.abs(
    (new Date(a).getTime() - new Date(b).getTime()) / (1000 * 60 * 60 * 24)
  );
}

function amountSimilarity(a: number, b: number): number {
  if (a === 0 && b === 0) return 100;
  const diff = Math.abs(a - b) / Math.max(a, b);
  if (diff === 0) return 100;
  if (diff <= 0.01) return 95; // 1% tolerance
  if (diff <= 0.05) return 80; // 5% tolerance
  if (diff <= 0.10) return 60; // 10% tolerance
  return 0;
}

function descriptionSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
  const na = normalize(a);
  const nb = normalize(b);
  if (na === nb) return 100;
  if (na.includes(nb) || nb.includes(na)) return 80;
  // Word overlap
  const wordsA = new Set(na.split(/\s+/).filter(w => w.length > 2));
  const wordsB = new Set(nb.split(/\s+/).filter(w => w.length > 2));
  const intersection = [...wordsA].filter(w => wordsB.has(w)).length;
  const union = new Set([...wordsA, ...wordsB]).size;
  return union > 0 ? Math.round((intersection / union) * 70) : 0;
}

// ─── Main matching function ───────────────────────────────────────────────────

/**
 * Finds the best match for each "pending" (unpaid) manual transaction
 * among a list of "automatic" (paid/imported) transactions.
 *
 * Scoring:
 *  - Amount similarity: 0-40 pts
 *  - Date proximity: 0-35 pts (within 3 days = 35, within 7 = 20, within 14 = 10)
 *  - Description similarity: 0-25 pts
 *
 * Minimum score to suggest a match: 60
 */
export function findMatches(
  pendingTransactions: Transaction[],
  importedTransactions: Transaction[],
  minScore = 60
): MatchResult[] {
  const results: MatchResult[] = [];

  for (const manual of pendingTransactions) {
    let bestScore = 0;
    let bestMatch: Transaction | null = null;
    let bestReason = '';

    for (const auto of importedTransactions) {
      if (auto.type !== manual.type) continue;

      const amtScore = amountSimilarity(manual.amount, auto.amount) * 0.40;
      const days = daysDiff(manual.date, auto.date);
      const dateScore =
        days === 0 ? 35 :
        days <= 3  ? 30 :
        days <= 7  ? 20 :
        days <= 14 ? 10 : 0;
      const descScore = descriptionSimilarity(manual.description, auto.description) * 0.25;

      const total = Math.round(amtScore + dateScore + descScore);

      if (total > bestScore) {
        bestScore = total;
        bestMatch = auto;
        const reasons: string[] = [];
        if (amtScore >= 30) reasons.push('valor similar');
        if (dateScore >= 20) reasons.push('data próxima');
        if (descScore >= 15) reasons.push('descrição similar');
        bestReason = reasons.join(', ') || 'correspondência parcial';
      }
    }

    if (bestMatch && bestScore >= minScore) {
      results.push({
        manualTx: manual,
        autoTx: bestMatch,
        score: bestScore,
        reason: bestReason,
      });
    }
  }

  // Sort by score descending
  return results.sort((a, b) => b.score - a.score);
}

// ─── React hook ───────────────────────────────────────────────────────────────

/**
 * useSmartMatch — given all transactions, finds pending manual ones
 * that likely correspond to paid/imported ones.
 *
 * "Manual pending" = paid: false, not recurring
 * "Auto/imported"  = paid: true, has tag 'importado' OR was created recently
 */
export function useSmartMatch(allTransactions: Transaction[]) {
  return useMemo(() => {
    const pending = allTransactions.filter(
      t => t.paid === false && !t.is_recurring
    );
    const imported = allTransactions.filter(
      t => t.paid === true && (
        (Array.isArray(t.tags) && t.tags.includes('importado')) ||
        t.source === 'import'
      )
    );

    if (pending.length === 0 || imported.length === 0) return [];
    return findMatches(pending, imported);
  }, [allTransactions]);
}

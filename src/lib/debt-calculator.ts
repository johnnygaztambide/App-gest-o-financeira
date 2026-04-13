type Method = 'snowball' | 'avalanche';

interface Debt {
  id: string;
  balance: number;
  monthly_rate: number;
  minimum_payment: number;
}

interface MonthResult {
  month: number;
  payments: Record<string, number>;
  totalInterest: number;
}

/**
 * Calcula plano de quitacao de dividas usando metodo Snowball ou Avalanche.
 *
 * Snowball: ordena por saldo ascendente (menor divida primeiro)
 * Avalanche: ordena por taxa descendente (maior juros primeiro)
 */
export function computePlan(debts: Debt[], extra: number, method: Method): MonthResult[] {
  if (!debts.length) return [];
  let items = debts.map(d => ({ ...d, balance: Number(d.balance), remaining: Number(d.balance), paid: false }));
  const sorted = [...items].sort((a, b) =>
    method === 'snowball' ? a.remaining - b.remaining : b.monthly_rate - a.monthly_rate
  );
  const months: MonthResult[] = [];
  let month = 0;
  let totalInterest = 0;

  while (sorted.some(d => d.remaining > 0) && month < 360) {
    month++;
    let extraPool = extra;
    const payments: Record<string, number> = {};
    sorted.forEach(d => {
      if (d.remaining <= 0) return;
      const interest = d.remaining * (d.monthly_rate / 100);
      totalInterest += interest;
      d.remaining += interest;
      const pay = Math.min(d.minimum_payment, d.remaining);
      payments[d.id] = pay;
      d.remaining -= pay;
    });
    // Apply extra to first unpaid
    const target = sorted.find(d => d.remaining > 0);
    if (target && extraPool > 0) {
      const extra2 = Math.min(extraPool, target.remaining);
      payments[target.id] = (payments[target.id] || 0) + extra2;
      target.remaining -= extra2;
    }
    months.push({ month, payments, totalInterest });
  }
  return months;
}

/**
 * Calcula economia de juros entre Snowball e Avalanche.
 */
export function calculateInterestSaved(debts: Debt[], extra: number): number {
  const snowball = computePlan(debts, extra, 'snowball');
  const avalanche = computePlan(debts, extra, 'avalanche');
  const snowballTotal = snowball[snowball.length - 1]?.totalInterest ?? 0;
  const avalancheTotal = avalanche[avalanche.length - 1]?.totalInterest ?? 0;
  return Math.abs(snowballTotal - avalancheTotal);
}

interface Split {
  id: string;
  amount: number;
  paid_by: string;
  participants: string[];
  settled: boolean;
}

interface DebtResolution {
  from: string;
  to: string;
  amount: number;
}

/**
 * Calcula balancos de divisao de despesas e resolve "quem deve para quem".
 *
 * Algoritmo two-pointer greedy:
 * 1. Calcula saldo de cada membro (positivo = credito, negativo = debito)
 * 2. Ordena credores e devedores por valor absoluto
 * 3. Usa dois ponteiros para minimizar numero de transacoes
 */
export function computeBalances(members: string[], splits: Split[]): DebtResolution[] {
  const balances: Record<string, number> = {};
  members.forEach(m => { balances[m] = 0; });

  splits.filter(s => !s.settled).forEach(s => {
    const share = Number(s.amount) / (s.participants.length || 1);
    s.participants.forEach(p => {
      if (p !== s.paid_by) {
        balances[s.paid_by] = (balances[s.paid_by] || 0) + share;
        balances[p] = (balances[p] || 0) - share;
      }
    });
  });

  const debts: DebtResolution[] = [];
  const pos = Object.entries(balances).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const neg = Object.entries(balances).filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);

  let i = 0, j = 0;
  while (i < pos.length && j < neg.length) {
    const [creditor, credit] = pos[i];
    const [debtor, debt] = neg[j];
    const amount = Math.min(credit, -debt);
    if (amount > 0.01) debts.push({ from: debtor, to: creditor, amount });
    pos[i][1] -= amount;
    neg[j][1] += amount;
    if (Math.abs(pos[i][1]) < 0.01) i++;
    if (Math.abs(neg[j][1]) < 0.01) j++;
  }
  return debts;
}

/**
 * Calcula total de despesas de um grupo.
 */
export function groupTotal(splits: Split[]): number {
  return splits.reduce((sum, s) => sum + Number(s.amount), 0);
}

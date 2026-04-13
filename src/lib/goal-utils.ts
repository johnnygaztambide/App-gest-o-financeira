type GoalStatus = 'not_started' | 'in_progress' | 'finished' | 'cancelled';

interface Goal {
  target_amount: number;
  current_amount: number;
  deadline?: string | null;
}

/**
 * Calcula status de uma meta baseado no progresso e deadline.
 *
 * Regras:
 * - pct >= 100% → 'finished'
 * - deadline passada e pct < 100% → 'cancelled'
 * - pct > 0% → 'in_progress'
 * - pct === 0% → 'not_started'
 */
export function getGoalStatus(goal: Goal): GoalStatus {
  const pct = Number(goal.target_amount) > 0
    ? (Number(goal.current_amount) / Number(goal.target_amount)) * 100
    : 0;
  if (pct >= 100) return 'finished';
  if (goal.deadline && new Date(goal.deadline) < new Date() && pct < 100) return 'cancelled';
  if (pct > 0) return 'in_progress';
  return 'not_started';
}

/**
 * Calcula dias restantes ate o deadline.
 * Retorna null se nao houver deadline.
 */
export function getDaysRemaining(deadline: string | null | undefined): number | null {
  if (!deadline) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(deadline);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Calcula aporte mensal necessario para atingir a meta ate o deadline.
 */
export function getMonthlyNeeded(goal: Goal): number | null {
  if (!goal.deadline) return null;
  const daysLeft = getDaysRemaining(goal.deadline);
  if (daysLeft === null || daysLeft <= 0) return null;
  const monthsLeft = daysLeft / 30;
  const remaining = Number(goal.target_amount) - Number(goal.current_amount);
  if (remaining <= 0) return 0;
  return remaining / monthsLeft;
}

import { describe, it, expect, vi, beforeEach } from "vitest";
import { getGoalStatus, getDaysRemaining, getMonthlyNeeded } from "@/lib/goal-utils";

describe("goal-utils — getGoalStatus", () => {
  beforeEach(() => {
    // Freeze "now" to 2024-06-01 for predictable tests
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-01T00:00:00Z"));
  });

  it("1. not_started quando current_amount é 0", () => {
    const goal = { target_amount: 10000, current_amount: 0, deadline: null };
    expect(getGoalStatus(goal)).toBe("not_started");
  });

  it("2. in_progress quando ha progresso mas nao completo", () => {
    const goal = { target_amount: 10000, current_amount: 3000, deadline: "2025-12-31" };
    expect(getGoalStatus(goal)).toBe("in_progress");
  });

  it("3. finished quando current_amount >= target_amount", () => {
    const goal = { target_amount: 10000, current_amount: 10000, deadline: null };
    expect(getGoalStatus(goal)).toBe("finished");

    const overGoal = { target_amount: 10000, current_amount: 12000, deadline: null };
    expect(getGoalStatus(overGoal)).toBe("finished");
  });

  it("4. cancelled quando deadline passou e nao completou", () => {
    const goal = { target_amount: 10000, current_amount: 3000, deadline: "2024-01-01" };
    expect(getGoalStatus(goal)).toBe("cancelled");
  });

  it("5. nao cancelled quando deadline ainda esta no futuro", () => {
    const goal = { target_amount: 10000, current_amount: 3000, deadline: "2025-12-31" };
    expect(getGoalStatus(goal)).toBe("in_progress");
  });

  it("6. finished tem prioridade sobre cancelled", () => {
    // Meta completa mesmo com deadline passada
    const goal = { target_amount: 10000, current_amount: 10000, deadline: "2024-01-01" };
    expect(getGoalStatus(goal)).toBe("finished");
  });
});

describe("goal-utils — getDaysRemaining", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-01T00:00:00Z"));
  });

  it("7. calcula dias corretamente", () => {
    expect(getDaysRemaining("2024-06-10")).toBe(9);
    expect(getDaysRemaining("2024-06-01")).toBe(0);
    expect(getDaysRemaining("2024-05-01")).toBeLessThan(0);
  });

  it("8. retorna null sem deadline", () => {
    expect(getDaysRemaining(null)).toBeNull();
    expect(getDaysRemaining(undefined)).toBeNull();
  });
});

describe("goal-utils — getMonthlyNeeded", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-06-01T00:00:00Z"));
  });

  it("9. calcula aporte mensal necessario", () => {
    const goal = { target_amount: 10000, current_amount: 4000, deadline: "2024-09-01" };
    // 92 days left ≈ 3.07 months, remaining = 6000, monthly ≈ 1956
    const needed = getMonthlyNeeded(goal);
    expect(needed).not.toBeNull();
    expect(needed!).toBeGreaterThan(1500);
    expect(needed!).toBeLessThan(2500);
  });

  it("10. retorna null sem deadline", () => {
    const goal = { target_amount: 10000, current_amount: 4000 };
    expect(getMonthlyNeeded(goal as any)).toBeNull();
  });

  it("11. retorna 0 quando meta ja esta completa", () => {
    const goal = { target_amount: 10000, current_amount: 10000, deadline: "2024-09-01" };
    expect(getMonthlyNeeded(goal)).toBe(0);
  });

  it("12. retorna null quando deadline ja passou", () => {
    const goal = { target_amount: 10000, current_amount: 4000, deadline: "2024-01-01" };
    expect(getMonthlyNeeded(goal)).toBeNull();
  });
});

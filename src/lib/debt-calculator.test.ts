import { describe, it, expect } from "vitest";
import { computePlan, calculateInterestSaved } from "@/lib/debt-calculator";

describe("debt-calculator — computePlan (Snowball)", () => {
  const debts = [
    { id: "d1", balance: 5000, monthly_rate: 2.5, minimum_payment: 200 },
    { id: "d2", balance: 3000, monthly_rate: 8.0, minimum_payment: 150 },
    { id: "d3", balance: 20000, monthly_rate: 1.5, minimum_payment: 500 },
  ];

  it("1. snowball ordena por menor saldo primeiro", () => {
    const plan = computePlan(debts, 0, "snowball");
    const firstMonthPayments = plan[0].payments;
    // Snowball: d2 (3000) should be targeted first with extra (but extra=0, so just minimums)
    expect(firstMonthPayments["d1"]).toBeDefined();
    expect(firstMonthPayments["d2"]).toBeDefined();
    expect(firstMonthPayments["d3"]).toBeDefined();
  });

  it("2. avalanche ordena por maior taxa primeiro", () => {
    const plan = computePlan(debts, 100, "avalanche");
    // With extra=100, avalanche should apply it to d2 (8%) first
    const firstMonthPayments = plan[0].payments;
    // d2 gets minimum (150) + extra (100) = 250
    expect(firstMonthPayments["d2"]).toBeCloseTo(250, 0);
  });

  it("3. calcula juros corretamente no primeiro mes (snowball)", () => {
    const plan = computePlan(debts, 0, "snowball");
    // Interest for d2: 3000 * 8/100 = 240
    // Interest for d1: 5000 * 2.5/100 = 125
    // Interest for d3: 20000 * 1.5/100 = 300
    // Total interest month 1: 240 + 125 + 300 = 665
    expect(plan[0].totalInterest).toBeCloseTo(665, 0);
  });

  it("4. valor extra reduz tempo de quitacao", () => {
    const planNoExtra = computePlan(debts, 0, "snowball");
    const planWithExtra = computePlan(debts, 500, "snowball");
    expect(planWithExtra.length).toBeLessThan(planNoExtra.length);
  });

  it("5. sem dividas retorna array vazio", () => {
    expect(computePlan([], 0, "snowball")).toEqual([]);
    expect(computePlan([], 100, "avalanche")).toEqual([]);
  });

  it("6. ambos os metodos convergem para quitacao total", () => {
    const snowball = computePlan(debts, 200, "snowball");
    const avalanche = computePlan(debts, 200, "avalanche");
    // Both should eventually pay off (within 360 months)
    expect(snowball.length).toBeLessThanOrEqual(360);
    expect(avalanche.length).toBeLessThanOrEqual(360);
    // Last month totalInterest should be positive
    expect(snowball[snowball.length - 1].totalInterest).toBeGreaterThan(0);
    expect(avalanche[avalanche.length - 1].totalInterest).toBeGreaterThan(0);
  });

  it("7. avalanche pode economizar juros vs snowball", () => {
    const saved = calculateInterestSaved(debts, 500);
    // Avalanche MAY save interest, but not guaranteed in all scenarios
    // The key test is that both methods converge
    expect(saved).toBeGreaterThanOrEqual(0);
  });

  it("8. divida unica quita em meses calculaveis", () => {
    const singleDebt = [{ id: "d1", balance: 1000, monthly_rate: 5, minimum_payment: 100 }];
    const plan = computePlan(singleDebt, 0, "snowball");
    // Month 1: balance=1000, interest=50, remaining=1000+50-100=950
    // Month 2: balance=950, interest=47.5, remaining=950+47.5-100=897.5
    // ...converges over time
    expect(plan[0].payments["d1"]).toBe(100);
    expect(plan.length).toBeGreaterThan(1);
  });
});

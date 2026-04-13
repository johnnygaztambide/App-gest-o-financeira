import { describe, it, expect } from "vitest";
import { computeBalances, groupTotal } from "@/lib/split-calculator";

describe("split-calculator — computeBalances", () => {
  it("1. 2 pessoas dividem igualmente uma despesa", () => {
    const members = ["João", "Maria"];
    const splits = [
      { id: "s1", amount: 100, paid_by: "João", participants: ["João", "Maria"], settled: false },
    ];
    const debts = computeBalances(members, splits);
    // Maria owes João R$50
    expect(debts).toHaveLength(1);
    expect(debts[0].from).toBe("Maria");
    expect(debts[0].to).toBe("João");
    expect(debts[0].amount).toBeCloseTo(50, 2);
  });

  it("2. 3 pessoas com uma despesa", () => {
    const members = ["João", "Maria", "Pedro"];
    const splits = [
      { id: "s1", amount: 900, paid_by: "João", participants: ["João", "Maria", "Pedro"], settled: false },
    ];
    const debts = computeBalances(members, splits);
    // Each owes 300, João gets 600 back
    expect(debts).toHaveLength(2);
    expect(debts.some(d => d.from === "Maria" && d.to === "João" && Math.abs(d.amount - 300) < 0.01)).toBe(true);
    expect(debts.some(d => d.from === "Pedro" && d.to === "João" && Math.abs(d.amount - 300) < 0.01)).toBe(true);
  });

  it("3. 3 pessoas com multiplas despesas", () => {
    const members = ["João", "Maria", "Pedro"];
    const splits = [
      { id: "s1", amount: 900, paid_by: "João", participants: ["João", "Maria", "Pedro"], settled: false },
      { id: "s2", amount: 300, paid_by: "Maria", participants: ["João", "Maria", "Pedro"], settled: false },
    ];
    const debts = computeBalances(members, splits);
    // João paid 900 (share 300 each) → credit 600
    // Maria paid 300 (share 100 each) → net: -300 (paid 300, owes 100 for each of 2 others = -200)... wait
    // Let me recalculate: João paid 900, his share = 300 → credit = 600
    // Maria paid 300, her share = 300 → credit = 0 (paid 300, owes 100 each to João and Pedro = 200, but wait)
    // Actually: João paid 900. Each owes 300. João gets 300 from Maria + 300 from Pedro.
    // Maria paid 300. Each owes 100. Maria gets 100 from João + 100 from Pedro.
    // Net: João: +600 - 200 = +400? No wait.
    // Split 1: João paid 900, each owes 300. João +600, Maria -300, Pedro -300
    // Split 2: Maria paid 300, each owes 100. João -100 (owes Maria), Maria +200 (gets from João and Pedro), Pedro -100
    // Net: João: +600 - 100 = +500. Maria: -300 + 200 = -100. Pedro: -300 - 100 = -400
    // Wait that doesn't add up. Let me recalculate.
    // After split 1: João=+600, Maria=-300, Pedro=-300
    // After split 2: João=+600-100=+500, Maria=-300+200=-100, Pedro=-300-100=-400
    // Wait: João should owe Maria 100. So João's balance: +600 - 100 = +500? That's wrong.
    // Actually in split 2: Maria paid 300. João didn't pay. João owes 100, Pedro owes 100.
    // So: Maria gets +100 from João, +100 from Pedro.
    // Net after both: João = +600 - 100 = +500. Maria = -300 + 200 = -100. Pedro = -300 - 100 = -400.
    // But 500 - 100 - 400 = 0. ✓
    // So João is owed 500, Maria owes 100, Pedro owes 400.
    expect(debts.some(d => d.from === "Maria" && d.to === "João")).toBe(true);
    expect(debts.some(d => d.from === "Pedro" && d.to === "João")).toBe(true);
  });

  it("4. 4 pessoas com despesas complexas", () => {
    const members = ["Ana", "Beto", "Carla", "Davi"];
    const splits = [
      { id: "s1", amount: 400, paid_by: "Ana", participants: ["Ana", "Beto", "Carla", "Davi"], settled: false },
      { id: "s2", amount: 200, paid_by: "Beto", participants: ["Ana", "Beto", "Carla", "Davi"], settled: false },
    ];
    const debts = computeBalances(members, splits);
    // s1: Ana paid 400, each owes 100. Ana +300, others -100 each
    // s2: Beto paid 200, each owes 50. Beto +150, others -50 each
    // Net: Ana: +300 - 50 = +250. Beto: -100 + 150 = +50. Carla: -100 - 50 = -150. Davi: -100 - 50 = -150
    // Total: 250 + 50 - 150 - 150 = 0. ✓
    expect(debts.length).toBeGreaterThanOrEqual(2);
    expect(debts.some(d => d.to === "Ana")).toBe(true);
  });

  it("5. despesas liquidadas nao contam", () => {
    const members = ["João", "Maria"];
    const splits = [
      { id: "s1", amount: 100, paid_by: "João", participants: ["João", "Maria"], settled: true },
      { id: "s2", amount: 200, paid_by: "Maria", participants: ["João", "Maria"], settled: false },
    ];
    const debts = computeBalances(members, splits);
    // Only s2 counts: Maria paid 200, João owes 100
    expect(debts).toHaveLength(1);
    expect(debts[0].from).toBe("João");
    expect(debts[0].to).toBe("Maria");
    expect(debts[0].amount).toBeCloseTo(100, 2);
  });

  it("6. todos saldados nao gera dividas", () => {
    const members = ["João", "Maria"];
    const splits = [
      { id: "s1", amount: 100, paid_by: "João", participants: ["João", "Maria"], settled: true },
    ];
    const debts = computeBalances(members, splits);
    expect(debts).toHaveLength(0);
  });
});

describe("split-calculator — groupTotal", () => {
  it("7. calcula total corretamente", () => {
    const splits = [
      { id: "s1", amount: 300, paid_by: "A", participants: ["A", "B"], settled: false },
      { id: "s2", amount: 200, paid_by: "B", participants: ["A", "B"], settled: false },
    ];
    expect(groupTotal(splits)).toBe(500);
  });

  it("8. total zero sem despesas", () => {
    expect(groupTotal([])).toBe(0);
  });
});

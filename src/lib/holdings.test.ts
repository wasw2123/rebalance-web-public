import { describe, it, expect } from "vitest";

import { partitionHoldings, applyOrder } from "./holdings";

type Row = { id: number; isLongTerm: boolean; displayOrder: number };

const row = (id: number, isLongTerm = false, displayOrder = id): Row => ({
  id,
  isLongTerm,
  displayOrder,
});

describe("partitionHoldings", () => {
  it("장기보유 여부로 active/longTerm을 나눈다", () => {
    const rows = [row(1), row(2, true), row(3)];
    const { active, longTerm } = partitionHoldings(rows);
    expect(active.map((r) => r.id)).toEqual([1, 3]);
    expect(longTerm.map((r) => r.id)).toEqual([2]);
  });

  it("받은 순서를 그대로 보존한다(서버가 displayOrder 순으로 주므로 재정렬하지 않음)", () => {
    const rows = [row(30), row(10), row(20, true), row(5, true)];
    const { active, longTerm } = partitionHoldings(rows);
    expect(active.map((r) => r.id)).toEqual([30, 10]);
    expect(longTerm.map((r) => r.id)).toEqual([20, 5]);
  });
});

describe("applyOrder (낙관적 재배열)", () => {
  it("orderedIds 순서로 재배열하고 displayOrder를 0부터 다시 매긴다", () => {
    const rows = [row(7), row(9), row(12), row(30)];
    const result = applyOrder(rows, [30, 12, 9, 7]);
    expect(result.map((r) => r.id)).toEqual([30, 12, 9, 7]);
    expect(result.map((r) => r.displayOrder)).toEqual([0, 1, 2, 3]);
  });

  it("입력 배열을 변경하지 않는다(순수 함수)", () => {
    const rows = [row(1), row(2)];
    applyOrder(rows, [2, 1]);
    expect(rows.map((r) => r.id)).toEqual([1, 2]);
  });
});

/**
 * buildGuidePlan excludedIds 기능 단위 테스트.
 * portfolio-detail.tsx의 private 함수를 직접 테스트하기 위해
 * lib/guide-plan.ts 로 추출한 순수 함수를 테스트한다.
 */
import { describe, it, expect } from "vitest";
import { buildGuidePlan } from "@/lib/guide-plan";
import type { PortfolioDetailResponse, PortfolioStatus } from "@/types/api";

const PORTFOLIO: PortfolioDetailResponse = {
  id: "p1",
  name: "테스트",
  currency: "KRW",
  stockRatio: 70,
  cashBalance: 1000000,
  deviationThreshold: 5,
  deviationAlertEnabled: true,
  totalStockValue: 1700000,
  totalValue: 2700000,
  createdAt: "",
  updatedAt: "",
  holdings: [
    {
      id: 1,
      displayOrder: 0,
      assetId: 10,
      ticker: "005930",
      nameKo: "삼성전자",
      nameEn: null,
      currency: "KRW",
      quantity: 10,
      weight: 5,
      absTargetPct: 0,
      isLongTerm: false,
      currentPrice: 70000,
      currentValue: 700000,
      priceFetchedAt: "",
    },
    {
      id: 2,
      displayOrder: 1,
      assetId: 20,
      ticker: "000660",
      nameKo: "SK하이닉스",
      nameEn: null,
      currency: "KRW",
      quantity: 5,
      weight: 5,
      absTargetPct: 0,
      isLongTerm: false,
      currentPrice: 200000,
      currentValue: 1000000,
      priceFetchedAt: "",
    },
  ],
};

const STATUS: PortfolioStatus = {
  portfolioId: "p1",
  portfolioName: "테스트",
  currency: "KRW",
  totalValue: 2700000,
  totalStockValue: 1700000,
  totalLongTermValue: 0,
  cashBalance: 1000000,
  targetStockRatio: 70,
  actualStockRatio: 63,
  stockDeviationPct: -7,
  targetCashRatio: 30,
  actualCashRatio: 37,
  cashDeviationPct: 7,
  isRebalanceNeeded: true,
  maxDeviationPct: 7,
  deviationThreshold: 5,
  holdings: [
    {
      holdingId: 1,
      assetId: 10,
      ticker: "005930",
      nameKo: "삼성전자",
      nameEn: null,
      quantity: 10,
      currentPrice: 70000,
      currentValue: 700000,
      weight: 5,
      isLongTerm: false,
      targetPct: 50,
      actualPct: 41,
      deviationPct: -9,
      action: "BUY",
      actionShares: 3,
      actionValue: 210000,
    },
    {
      holdingId: 2,
      assetId: 20,
      ticker: "000660",
      nameKo: "SK하이닉스",
      nameEn: null,
      quantity: 5,
      currentPrice: 200000,
      currentValue: 1000000,
      weight: 5,
      isLongTerm: false,
      targetPct: 50,
      actualPct: 59,
      deviationPct: 9,
      action: "SELL",
      actionShares: -2,
      actionValue: 400000,
    },
  ],
  priceFetchedAt: null,
  calculatedAt: "",
};

describe("buildGuidePlan", () => {
  it("excludedIds 없이 전체 종목 업데이트를 반환한다", () => {
    const plan = buildGuidePlan(PORTFOLIO, STATUS, new Set());
    expect(plan).not.toBeNull();
    expect(plan!.updates).toHaveLength(2);
  });

  it("excludedIds에 포함된 종목은 updates에서 제외된다", () => {
    const plan = buildGuidePlan(PORTFOLIO, STATUS, new Set([1]));
    expect(plan).not.toBeNull();
    expect(plan!.updates).toHaveLength(1);
    expect(plan!.updates[0].holdingId).toBe(2);
  });

  it("BUY 종목 제외 시 cashBalance는 해당 actionValue를 빼지 않는다", () => {
    // 전체: cashBalance = 1000000 - 210000(BUY 삼성) + 400000(SELL 하이닉스) = 1190000
    const fullPlan = buildGuidePlan(PORTFOLIO, STATUS, new Set());
    // 삼성 BUY 제외: cashBalance = 1000000 + 400000 = 1400000
    const partialPlan = buildGuidePlan(PORTFOLIO, STATUS, new Set([1]));
    expect(fullPlan!.cashBalance).toBe(1190000);
    expect(partialPlan!.cashBalance).toBe(1400000);
  });

  it("SELL 종목 제외 시 cashBalance는 해당 actionValue를 더하지 않는다", () => {
    // 하이닉스 SELL 제외: cashBalance = 1000000 - 210000 = 790000
    const partialPlan = buildGuidePlan(PORTFOLIO, STATUS, new Set([2]));
    expect(partialPlan!.cashBalance).toBe(790000);
  });

  it("모든 종목 제외 시 updates가 빈 배열이고 cashBalance는 원래 값이다", () => {
    const plan = buildGuidePlan(PORTFOLIO, STATUS, new Set([1, 2]));
    expect(plan!.updates).toHaveLength(0);
    expect(plan!.cashBalance).toBe(1000000);
  });

  it("status.holdings에 없는 stale holdingId는 무시된다", () => {
    // 존재하지 않는 id 999를 excludedIds에 넣어도 오류 없이 동작
    const plan = buildGuidePlan(PORTFOLIO, STATUS, new Set([999]));
    expect(plan!.updates).toHaveLength(2);
  });

  it("portfolio나 status가 null이면 null을 반환한다", () => {
    expect(buildGuidePlan(null, STATUS, new Set())).toBeNull();
    expect(buildGuidePlan(PORTFOLIO, null, new Set())).toBeNull();
  });
});

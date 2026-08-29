import { describe, it, expect } from "vitest";
import {
  createPortfolioSchema,
  updatePortfolioSchema,
  addHoldingSchema,
  updateHoldingSchema,
  simulateSchema,
  WEIGHT_STEPS,
  WEIGHT_MIN,
  WEIGHT_MAX,
} from "./portfolio";

describe("createPortfolioSchema", () => {
  const base = {
    name: "내 한국주식",
    currency: "KRW",
    stockRatio: 70,
    cashBalance: 1000000,
  };

  it("정상 입력을 통과시키고 deviationThreshold 기본값 5를 채운다", () => {
    const r = createPortfolioSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.deviationThreshold).toBe(5);
  });

  it("이름이 비면 실패", () => {
    expect(createPortfolioSchema.safeParse({ ...base, name: "  " }).success).toBe(
      false,
    );
  });

  it("stockRatio가 0~100을 벗어나면 실패", () => {
    expect(createPortfolioSchema.safeParse({ ...base, stockRatio: 120 }).success).toBe(
      false,
    );
    expect(createPortfolioSchema.safeParse({ ...base, stockRatio: -1 }).success).toBe(
      false,
    );
  });

  it("cashBalance 음수면 실패, 문자열 숫자는 통과(coerce)", () => {
    expect(createPortfolioSchema.safeParse({ ...base, cashBalance: -10 }).success).toBe(
      false,
    );
    expect(createPortfolioSchema.safeParse({ ...base, cashBalance: "5000" }).success).toBe(
      true,
    );
  });

  it("deviationThreshold는 1~20만 허용", () => {
    expect(
      createPortfolioSchema.safeParse({ ...base, deviationThreshold: 0 }).success,
    ).toBe(false);
    expect(
      createPortfolioSchema.safeParse({ ...base, deviationThreshold: 21 }).success,
    ).toBe(false);
  });

  it("알 수 없는 통화는 실패", () => {
    expect(createPortfolioSchema.safeParse({ ...base, currency: "JPY" }).success).toBe(
      false,
    );
  });
});

describe("updatePortfolioSchema", () => {
  it("부분 입력(빈 객체 포함)을 허용한다", () => {
    expect(updatePortfolioSchema.safeParse({}).success).toBe(true);
    expect(updatePortfolioSchema.safeParse({ name: "변경" }).success).toBe(true);
  });

  it("값이 주어지면 동일 규칙으로 검증한다", () => {
    expect(updatePortfolioSchema.safeParse({ stockRatio: 999 }).success).toBe(false);
  });

  it("weightMode와 cashWeight 유효성을 검증한다", () => {
    // 정상 입력
    expect(updatePortfolioSchema.safeParse({ weightMode: "absolute" }).success).toBe(true);
    expect(updatePortfolioSchema.safeParse({ weightMode: "relative" }).success).toBe(true);
    expect(updatePortfolioSchema.safeParse({ cashWeight: 10 }).success).toBe(true);
    expect(updatePortfolioSchema.safeParse({ cashWeight: 1 }).success).toBe(true);
    expect(updatePortfolioSchema.safeParse({ cashWeight: 20 }).success).toBe(true);

    // 비정상 입력
    expect(updatePortfolioSchema.safeParse({ weightMode: "INVALID" }).success).toBe(false);
    expect(updatePortfolioSchema.safeParse({ cashWeight: 0 }).success).toBe(false);
    expect(updatePortfolioSchema.safeParse({ cashWeight: 21 }).success).toBe(false);
    expect(updatePortfolioSchema.safeParse({ cashWeight: 1.5 }).success).toBe(false);
  });

  it("절대 비중 모드(ABSOLUTE)에서 총 주식 비중(sum of target percentages)이 100%를 초과하면 실패한다", () => {
    const validPayload = {
      weightMode: "absolute",
      holdings: [
        { holdingId: 1, weight: 50 },
        { holdingId: 2, weight: 50 },
      ],
    };
    expect(updatePortfolioSchema.safeParse(validPayload).success).toBe(true);

    const invalidPayload = {
      weightMode: "absolute",
      holdings: [
        { holdingId: 1, weight: 60 },
        { holdingId: 2, weight: 50 },
      ],
    };
    const r = updatePortfolioSchema.safeParse(invalidPayload);
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues[0].message).toContain("100%를 초과할 수 없습니다");
    }
  });

  it("상대 비중 모드(RELATIVE)에서는 총 주식 비중이 100%를 초과해도 허용한다", () => {
    const relativePayload = {
      weightMode: "relative",
      holdings: [
        { holdingId: 1, weight: 60 },
        { holdingId: 2, weight: 50 },
      ],
    };
    expect(updatePortfolioSchema.safeParse(relativePayload).success).toBe(true);
  });
});

describe("addHoldingSchema", () => {
  const base = { assetId: 1, quantity: 10, weight: 3 };

  it("정상 입력 통과 + isLongTerm 기본 false", () => {
    const r = addHoldingSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.isLongTerm).toBe(false);
  });

  it("quantity는 0 이상의 정수만 허용", () => {
    expect(addHoldingSchema.safeParse({ ...base, quantity: 0 }).success).toBe(true);
    expect(addHoldingSchema.safeParse({ ...base, quantity: 1.5 }).success).toBe(false);
  });

  it("weight는 0.5 또는 정수(0.5~20)만 허용", () => {
    expect(addHoldingSchema.safeParse({ ...base, weight: 0.5 }).success).toBe(true);
    expect(addHoldingSchema.safeParse({ ...base, weight: 3 }).success).toBe(true);
    expect(addHoldingSchema.safeParse({ ...base, weight: 20 }).success).toBe(true);
    // 0.5 외의 소수는 거부
    expect(addHoldingSchema.safeParse({ ...base, weight: 1.5 }).success).toBe(false);
    expect(addHoldingSchema.safeParse({ ...base, weight: 0.3 }).success).toBe(false);
    // 범위 밖
    expect(addHoldingSchema.safeParse({ ...base, weight: -1 }).success).toBe(false);
    expect(addHoldingSchema.safeParse({ ...base, weight: 21 }).success).toBe(false);
  });
});

describe("WEIGHT_STEPS (스텝퍼 스케일)", () => {
  it("WEIGHT_MIN에서 시작해 오름차순이고 WEIGHT_MAX에서 끝난다", () => {
    expect(WEIGHT_STEPS[0]).toBe(WEIGHT_MIN);
    expect(WEIGHT_STEPS.at(-1)).toBe(WEIGHT_MAX);
    for (let i = 1; i < WEIGHT_STEPS.length; i++) {
      expect(WEIGHT_STEPS[i]).toBeGreaterThan(WEIGHT_STEPS[i - 1]);
    }
  });

  it("모든 칸이 가중치 스키마를 통과한다 (규칙과 스케일이 어긋나지 않음)", () => {
    for (const w of WEIGHT_STEPS) {
      expect(
        addHoldingSchema.safeParse({ assetId: 1, quantity: 1, weight: w }).success,
      ).toBe(true);
    }
  });
});

describe("updateHoldingSchema", () => {
  it("부분 입력 허용, 규칙 위반은 거부", () => {
    expect(updateHoldingSchema.safeParse({}).success).toBe(true);
    expect(updateHoldingSchema.safeParse({ weight: 5 }).success).toBe(true);
    expect(updateHoldingSchema.safeParse({ weight: 50 }).success).toBe(false);
  });
});

describe("simulateSchema", () => {
  it("양수 금액을 통과시키고 fullRebalance 기본값 true를 채운다", () => {
    const r = simulateSchema.safeParse({ additionalCash: 1000000 });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.fullRebalance).toBe(true);
  });

  it("0과 문자열 숫자(coerce)도 통과한다", () => {
    expect(simulateSchema.safeParse({ additionalCash: 0 }).success).toBe(true);
    expect(simulateSchema.safeParse({ additionalCash: "5000" }).success).toBe(
      true,
    );
  });

  it("음수 금액은 거부한다", () => {
    expect(simulateSchema.safeParse({ additionalCash: -1 }).success).toBe(false);
  });

  it("fullRebalance를 명시하면 그 값을 쓴다", () => {
    const r = simulateSchema.safeParse({
      additionalCash: 100,
      fullRebalance: false,
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.fullRebalance).toBe(false);
  });
});

/**
 * 포트폴리오/종목 폼 검증 스키마 (Zod) — React Hook Form과 함께 사용.
 *
 * 규칙 출처(docs/backend/ARCHITECTURE.md): stockRatio 0~100, deviationThreshold 1~20,
 * weight 1~20, quantity > 0, cashBalance ≥ 0. 백엔드와 동일 규칙을 선검증해 왕복을 줄인다.
 * 폼 입력은 문자열로 오므로 숫자 필드는 coerce한다.
 */
import { z } from "zod";

export const STOCK_RATIO_MIN = 0;
export const STOCK_RATIO_MAX = 100;
/** 생성 시 기본 주식 목표 비중 (상세에서 즉시 조정 가능) */
export const STOCK_RATIO_DEFAULT = 70;
/** 가중치 최소 0(목표 비중 없음) ~ 최대 20. 허용 값은 0, 0.5 또는 정수. */
export const WEIGHT_MIN = 0;
export const WEIGHT_MAX = 20;
/**
 * 가중치 스텝퍼가 좌우 화살표로 이동하는 이산 스케일 = 유효 값 전체.
 * 0(목표 비중 없음), 0.5(소액 위성) + 정수 1~20.
 */
export const WEIGHT_STEPS: readonly number[] = [
  0,
  0.5,
  ...Array.from({ length: WEIGHT_MAX }, (_, i) => i + 1),
];
export const DEVIATION_THRESHOLD_MIN = 1;
export const DEVIATION_THRESHOLD_MAX = 20;
export const DEVIATION_THRESHOLD_DEFAULT = 5;

const currency = z.enum(["KRW", "USD"], {
  message: "통화를 선택해 주세요.",
});

const stockRatio = z.coerce
  .number()
  .min(STOCK_RATIO_MIN, `주식 비중은 ${STOCK_RATIO_MIN} 이상이어야 합니다.`)
  .max(STOCK_RATIO_MAX, `주식 비중은 ${STOCK_RATIO_MAX} 이하여야 합니다.`);

const cashBalance = z.coerce
  .number()
  .min(0, "현금 잔액은 0 이상이어야 합니다.");

const deviationThreshold = z.coerce
  .number()
  .int("정수로 입력해 주세요.")
  .min(DEVIATION_THRESHOLD_MIN, `괴리 임계치는 ${DEVIATION_THRESHOLD_MIN} 이상이어야 합니다.`)
  .max(DEVIATION_THRESHOLD_MAX, `괴리 임계치는 ${DEVIATION_THRESHOLD_MAX} 이하여야 합니다.`);

const name = z
  .string()
  .trim()
  .min(1, "이름을 입력해 주세요.")
  .max(100, "이름은 100자 이하여야 합니다.");

const weightMode = z.enum(["relative", "absolute"]);

const cashWeight = z.coerce
  .number()
  .int("정수로 입력해 주세요.")
  .min(1, "현금 가중치는 1 이상이어야 합니다.")
  .max(20, "현금 가중치는 20 이하여야 합니다.");

export const createPortfolioSchema = z.object({
  name,
  currency,
  stockRatio,
  cashBalance,
  deviationThreshold: deviationThreshold.default(DEVIATION_THRESHOLD_DEFAULT),
  weightMode: weightMode.default("relative"),
  cashWeight: cashWeight.default(1),
});

/** 생성 폼은 이름·통화만 받는다. 나머지(비중·현금·임계치)는 기본값으로 만들고 상세에서 조정. */
export const createPortfolioBasicSchema = z.object({ name, currency });

export const updatePortfolioSchema = z
  .object({
    name: name.optional(),
    stockRatio: stockRatio.optional(),
    cashBalance: cashBalance.optional(),
    deviationThreshold: deviationThreshold.optional(),
    weightMode: weightMode.optional(),
    cashWeight: cashWeight.optional(),
    holdings: z
      .array(
        z.object({
          holdingId: z.coerce.number().int().positive(),
          weight: z.coerce.number().min(0, "가중치는 0 이상이어야 합니다."),
        })
      )
      .optional(),
  })
  .refine(
    (data) => {
      if (data.weightMode === "absolute" && data.holdings) {
        const sum = data.holdings.reduce((acc, h) => acc + h.weight, 0);
        return sum <= 100;
      }
      return true;
    },
    {
      message: "절대 비중 모드에서 총 주식 비중은 100%를 초과할 수 없습니다.",
      path: ["holdings"],
    }
  );

const quantity = z.coerce
  .number()
  .int("정수로 입력해 주세요.")
  .min(0, "수량은 0 이상이어야 합니다.");

const weight = z.coerce
  .number()
  .min(WEIGHT_MIN, `가중치는 ${WEIGHT_MIN} 이상이어야 합니다.`)
  .max(WEIGHT_MAX, `가중치는 ${WEIGHT_MAX} 이하여야 합니다.`)
  // 0.5는 빠른 선택 버튼 전용 예외, 나머지는 정수 단위 (0 포함).
  .refine((v) => v === 0.5 || Number.isInteger(v), "가중치는 0, 0.5 또는 정수여야 합니다.");

export const addHoldingSchema = z.object({
  assetId: z.coerce.number().int().positive(),
  quantity,
  weight,
  absTargetPct: z.coerce.number().min(0).max(100).optional(),
  isLongTerm: z.boolean().default(false),
});

export const updateHoldingSchema = z.object({
  quantity: quantity.optional(),
  weight: weight.optional(),
  absTargetPct: z.coerce.number().min(0).max(100).optional(),
  isLongTerm: z.boolean().optional(),
});

/** 추가 불입 시뮬레이션 — 금액은 0 이상(문자열 입력 coerce), fullRebalance 기본 true. */
export const simulateSchema = z.object({
  additionalCash: z.coerce
    .number()
    .min(0, "추가 금액은 0 이상이어야 합니다."),
  fullRebalance: z.boolean().default(true),
});

// 폼 입력(coerce 전, RHF defaultValues용)과 출력(파싱 후, 제출 페이로드용)을 구분한다.
export type CreatePortfolioInput = z.input<typeof createPortfolioSchema>;
export type CreatePortfolioValues = z.output<typeof createPortfolioSchema>;
export type CreatePortfolioBasicInput = z.input<typeof createPortfolioBasicSchema>;
export type CreatePortfolioBasicValues = z.output<typeof createPortfolioBasicSchema>;
export type UpdatePortfolioInput = z.input<typeof updatePortfolioSchema>;
export type UpdatePortfolioValues = z.output<typeof updatePortfolioSchema>;
export type AddHoldingInput = z.input<typeof addHoldingSchema>;
export type AddHoldingValues = z.output<typeof addHoldingSchema>;
export type UpdateHoldingInput = z.input<typeof updateHoldingSchema>;
export type UpdateHoldingValues = z.output<typeof updateHoldingSchema>;
export type SimulateInput = z.input<typeof simulateSchema>;
export type SimulateValues = z.output<typeof simulateSchema>;

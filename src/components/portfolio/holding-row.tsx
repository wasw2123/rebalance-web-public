"use client";

import {
  useUpdateHolding,
  useToggleLongTerm,
  useDeleteHolding,
  useUpdatePortfolio,
} from "@/hooks/portfolios";
import { getDisplayName, formatMoney, toNumber, pct, signedPct, isExceeded } from "@/lib/format";
import { WEIGHT_MIN, WEIGHT_MAX } from "@/lib/validations/portfolio";
import type { Currency, HoldingBrief, HoldingStatus } from "@/types/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { WeightBar } from "@/components/rebalance/weight-bar";
import { ACTION_LABEL, ACTION_CLASS } from "@/components/rebalance/action";
import { ConfirmDialog } from "./confirm-dialog";
import { WeightPicker } from "./weight-picker";
import { Skeleton } from "@/components/ui/skeleton";
import { FileText, Trash2 } from "lucide-react";


/**
 * 보유 종목 한 줄 — 수량·가중치를 인라인 입력으로 즉시 수정(onBlur 저장),
 * 장기보유 토글·삭제 제공. 가격 미확정(null)이면 "가격 조회 중"으로 표시한다.
 *
 * 드래그 재정렬은 SortableHoldingRow가 dnd-kit 바인딩을 만들어 주입한다(이 컴포넌트는
 * dnd-kit을 모른다): 컨테이너 ref/style을 `<li>`에 적용하고, `dragHandle` 노드를 윗줄(종목명) 우측 끝에 렌더.
 */
export function HoldingRow({
  portfolioId,
  holding,
  currency,
  dragHandle,
  containerRef,
  style,
  holdingStatus,
  deviationThreshold = 5,
  weightBarMax = 100,
  weightMode = "relative",
  onTargetPctChange,
  portfolioStockRatio,
  onNoteOpen,
}: {
  portfolioId: string;
  holding: HoldingBrief;
  currency: Currency;
  dragHandle?: React.ReactNode;
  containerRef?: (node: HTMLElement | null) => void;
  style?: React.CSSProperties;
  holdingStatus?: HoldingStatus | null;
  deviationThreshold?: number;
  weightBarMax?: number;
  weightMode?: "relative" | "absolute";
  onTargetPctChange?: (holdingId: number, value: number) => void;
  portfolioStockRatio?: number;
  onNoteOpen?: () => void;
}) {
  const update = useUpdateHolding(portfolioId);
  const toggle = useToggleLongTerm(portfolioId);
  const del = useDeleteHolding(portfolioId);
  const updatePortfolio = useUpdatePortfolio(portfolioId);

  const saveQuantity = (e: React.FocusEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    if (Number.isInteger(v) && v >= 0 && v !== holding.quantity) {
      update.mutate({ holdingId: holding.id, body: { quantity: v } });
    }
  };
  // 0, 0.5(프리셋 전용) 또는 정수만 유효. 확정값(프리셋 클릭·입력 blur)에서만 들어온다.
  const saveWeight = (v: number) => {
    const valid = v === 0.5 || Number.isInteger(v);
    if (valid && v >= WEIGHT_MIN && v <= WEIGHT_MAX && v !== holding.weight) {
      update.mutate({ holdingId: holding.id, body: { weight: v } });
    }
  };

  const priceUnavailable =
    holding.currentValue == null || holding.currentPrice == null;

  const showRebalance =
    !holding.isLongTerm &&
    holdingStatus != null &&
    holdingStatus.targetPct != null &&
    holdingStatus.actualPct != null;
  const exceeded =
    showRebalance && isExceeded(holdingStatus!.deviationPct, deviationThreshold);

  return (
    <li
      ref={containerRef}
      style={style}
      className="flex flex-col gap-1.5 px-4 py-3"
    >
      {/* 줄1: 노트아이콘 + 종목명 + 비중바(가운데 정렬 수치) + 드래그핸들 */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onNoteOpen}
          className="shrink-0 rounded p-2 text-text-secondary transition-colors hover:bg-muted hover:text-text-primary"
          aria-label={`${getDisplayName(holding)} 노트`}
        >
          <FileText className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
          <span
            className="truncate text-lg font-semibold text-text-primary max-w-full"
            title={getDisplayName(holding)}
          >
            {getDisplayName(holding)}
          </span>
          {holding.isLongTerm && (
            <span className="shrink-0 whitespace-nowrap rounded bg-accent px-1.5 py-0.5 text-sm text-accent-foreground">
              리밸런싱 제외
            </span>
          )}
        </div>

        {!holding.isLongTerm && holdingStatus == null && (
          <div className="flex shrink-0 items-start gap-3">
            <div className="w-44">
              <Skeleton className="h-2 w-full rounded" />
              <div className="mt-1 flex justify-center">
                <Skeleton className="h-3 w-24 rounded" />
              </div>
            </div>
          </div>
        )}

        {showRebalance && (
          <div className="flex shrink-0 items-start gap-3">
            {holdingStatus!.action != null && holdingStatus!.action !== "HOLD" && (
              <div className="shrink-0 whitespace-nowrap text-right text-sm">
                <p className={`font-medium ${ACTION_CLASS[holdingStatus!.action]}`}>
                  {ACTION_LABEL[holdingStatus!.action]}{" "}
                  {Math.abs(holdingStatus!.actionShares!)}주
                </p>
              </div>
            )}
            <div className="w-44">
              <WeightBar
                targetPct={toNumber(holdingStatus!.targetPct!)}
                actualPct={toNumber(holdingStatus!.actualPct!)}
                exceeded={exceeded}
                scaleMax={weightBarMax}
              />
              <p className="mt-0.5 text-center text-sm text-text-secondary">
                {pct(holdingStatus!.targetPct!)} · {pct(holdingStatus!.actualPct!)}
                {holdingStatus!.deviationPct != null && (
                  <span className={exceeded ? " text-warning" : ""}>
                    {" "}({signedPct(holdingStatus!.deviationPct)})
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {dragHandle}
      </div>

      {/* 줄2: 티커·비중·수량 + 가격 + 제외/삭제 아이콘 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-sm font-medium text-text-primary">{holding.ticker}</span>
        {!holding.isLongTerm && (
          weightMode === "relative" ? (
            <div className="flex items-center gap-1 text-sm font-medium text-text-primary">
              목표
              <WeightPicker
                value={holding.weight}
                onChange={saveWeight}
                ariaLabel={`${holding.ticker} 상대 비중`}
              />
            </div>
          ) : (
            <label className="flex items-center gap-1 text-sm font-medium text-text-primary">
              목표
              <div className="flex items-center gap-1">
                <Input
                  id={`target-pct-${holding.id}`}
                  key={holding.absTargetPct != null ? Number(holding.absTargetPct) : 0}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="any"
                  defaultValue={holding.absTargetPct != null ? Number(holding.absTargetPct) : 0}
                  onBlur={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && onTargetPctChange) {
                      onTargetPctChange(holding.id, val);
                    }
                  }}
                  aria-label="목표 비중 (%)"
                  className="h-8 w-12 px-2 text-center"
                />
                <span className="text-sm font-medium text-text-primary">%</span>
              </div>
            </label>
          )
        )}
        <label className="flex items-center gap-1 text-sm font-medium text-text-primary">
          수량
          <Input
            key={holding.quantity}
            type="number"
            inputMode="numeric"
            min={0}
            defaultValue={holding.quantity}
            onBlur={saveQuantity}
            aria-label={`${holding.ticker} 수량`}
            className="h-8 w-16 px-2 text-center"
          />
        </label>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-right text-base text-text-primary">
            {priceUnavailable ? (
              <span className="text-text-secondary">가격 조회 중</span>
            ) : (
              <>
                <span>{formatMoney(holding.currentValue, currency)}</span>
                <span className="ml-1.5 text-sm text-text-secondary">
                  주당 {formatMoney(holding.currentPrice, currency)}
                </span>
              </>
            )}
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (weightMode === "absolute") {
                if (holding.isLongTerm) {
                  if (portfolioStockRatio !== undefined) {
                    const newStockRatio = Math.min(100, portfolioStockRatio + holding.weight);
                    updatePortfolio.mutate({ stockRatio: newStockRatio });
                  }
                  toggle.mutate(holding.id);
                } else {
                  if (portfolioStockRatio !== undefined) {
                    const pctVal = holdingStatus?.targetPct != null ? toNumber(holdingStatus.targetPct) : 0;
                    const newStockRatio = Math.max(0, portfolioStockRatio - pctVal);
                    updatePortfolio.mutate({ stockRatio: newStockRatio });
                  }
                  toggle.mutate(holding.id);
                }
              } else {
                toggle.mutate(holding.id);
              }
            }}
          >
            {holding.isLongTerm ? "편입" : "제외"}
          </Button>
          <ConfirmDialog
            triggerLabel={<Trash2 className="h-4 w-4" />}
            triggerVariant="ghost"
            triggerSize="sm"
            title="종목 삭제"
            description={`${getDisplayName(holding)}을(를) 삭제할까요?`}
            confirmLabel="삭제"
            onConfirm={() => del.mutate(holding.id)}
          />
        </div>
      </div>
    </li>
  );
}

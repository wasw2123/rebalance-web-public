"use client";

import { useMemo } from "react";
import { PortfolioDetailResponse, PortfolioStatus } from "@/types/api";
import { formatMoney, getDisplayName } from "@/lib/format";
import { ACTION_LABEL, ACTION_CLASS } from "@/components/rebalance/action";
import { ConfirmDialog } from "@/components/portfolio/confirm-dialog";
import { buildGuidePlan } from "@/lib/guide-plan";
import { CheckCircle2 } from "lucide-react";

export function RebalanceGuideCard({
  portfolio,
  status,
  excludedIds,
  onToggleExclude,
  onApply,
  isApplying,
}: {
  portfolio: PortfolioDetailResponse;
  status: PortfolioStatus;
  excludedIds: Set<number>;
  onToggleExclude: (holdingId: number) => void;
  onApply: (updates: { holdingId: number; quantity: number }[], newCashBalance: number) => void;
  isApplying: boolean;
}) {
  const { currency } = portfolio;
  
  // BUY나 SELL 액션이 있는 종목만 필터링 (화면에 보여줄 용도)
  const actionHoldings = useMemo(() => {
    return status.holdings
      .filter((h) => h.action != null && h.action !== "HOLD")
      .map((h) => {
        const item = portfolio.holdings.find((x) => x.id === h.holdingId);
        return { status: h, item };
      })
      .filter((h): h is { status: typeof h.status; item: NonNullable<typeof h.item> } => h.item != null);
  }, [portfolio.holdings, status.holdings]);

  // 실제 적용될 업데이트 내역 (체크박스 상태 반영됨)
  const guidePlan = useMemo(
    () => buildGuidePlan(portfolio, status, excludedIds),
    [portfolio, status, excludedIds]
  );

  if (actionHoldings.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
        <div className="flex items-center gap-2 px-4 py-3.5 bg-muted/20">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <p className="text-sm font-medium text-text-primary">
            추가로 리밸런싱할 내역이 없습니다.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-4 py-3 bg-muted/20">
        <div>
          <h2 className="font-semibold text-text-primary">리밸런싱 가이드</h2>
          <p className="text-xs text-text-secondary mt-0.5">
            목표 비중 달성을 위해 필요한 매매 수량입니다.
          </p>
        </div>
        {guidePlan && (
          <ConfirmDialog
            triggerLabel={isApplying ? "적용 중…" : "리밸런싱 일괄 적용"}
            triggerVariant="default"
            triggerDisabled={guidePlan.updates.length === 0 || isApplying}
            title="리밸런싱 일괄 적용"
            description={`체크된 ${guidePlan.updates.length}개 종목의 수량을 변경합니다. 계속할까요?`}
            confirmLabel="적용"
            confirmVariant="default"
            onConfirm={() => onApply(guidePlan.updates, guidePlan.cashBalance)}
          />
        )}
      </div>
      
      <div className="p-0">
        <ul className="divide-y divide-border/60">
          {actionHoldings.map(({ status: h, item }) => {
            const isExcluded = excludedIds.has(h.holdingId);
            return (
              <li
                key={h.holdingId}
                onClick={() => onToggleExclude(h.holdingId)}
                className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
                  isExcluded ? "opacity-50" : "hover:bg-muted/30"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!isExcluded}
                    onChange={() => onToggleExclude(h.holdingId)}
                    className="h-4 w-4 shrink-0 rounded border-input accent-primary cursor-pointer"
                  />
                  <div className="flex min-w-0 flex-col">
                    <span 
                      className="truncate text-sm font-medium text-text-primary"
                      title={getDisplayName(item!)}
                    >
                      {getDisplayName(item!)}
                    </span>
                    <span className="truncate text-xs text-text-secondary">
                      {item!.ticker}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end pl-2">
                  <span className={`text-sm font-bold ${ACTION_CLASS[h.action!]}`}>
                    {ACTION_LABEL[h.action!]} {Math.abs(h.actionShares!)}주
                  </span>
                  {h.actionValue != null && (
                    <span className="text-xs text-text-secondary">
                      {h.action === "BUY" ? "-" : "+"}
                      {formatMoney(Math.abs(Number(h.actionValue)), currency)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

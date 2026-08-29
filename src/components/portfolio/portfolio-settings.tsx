"use client";

import { useState, useEffect } from "react";

import { useUpdatePortfolio } from "@/hooks/portfolios";
import { toNumber } from "@/lib/format";
import {
  STOCK_RATIO_MIN,
  STOCK_RATIO_MAX,
  DEVIATION_THRESHOLD_MIN,
  DEVIATION_THRESHOLD_MAX,
} from "@/lib/validations/portfolio";
import type { PortfolioDetailResponse } from "@/types/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { MoneyInput } from "./money-input";

/**
 * 포트폴리오 인라인 설정 — 자주 조정하는 항목(비중 슬라이더, 현금 잔액, 괴리 임계치)만 메인 화면에 노출.
 * 덜 변경하는 항목(이름, 비중 모드, 괴리 알림, 삭제)은 PortfolioSettingsPage로 분리됨.
 */
export function PortfolioSettings({
  portfolio,
  weightMode,
  targetStockRatio,
  trailing,
}: {
  portfolio: PortfolioDetailResponse;
  weightMode: "relative" | "absolute";
  targetStockRatio?: number;
  trailing?: React.ReactNode;
}) {
  const update = useUpdatePortfolio(portfolio.id);
  const [stockRatio, setStockRatio] = useState(Number(portfolio.stockRatio));

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStockRatio(Number(portfolio.stockRatio));
  }, [portfolio.stockRatio]);

  const saveStockRatio = () => {
    if (stockRatio !== portfolio.stockRatio) update.mutate({ stockRatio });
  };
  const saveCash = (v: number) => {
    if (v !== toNumber(portfolio.cashBalance)) update.mutate({ cashBalance: v });
  };
  const saveThreshold = (e: React.FocusEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    if (
      Number.isInteger(v) &&
      v >= DEVIATION_THRESHOLD_MIN &&
      v <= DEVIATION_THRESHOLD_MAX &&
      v !== portfolio.deviationThreshold
    ) {
      update.mutate({ deviationThreshold: v });
    }
  };

  return (
    <div className="ml-auto max-w-xs space-y-2">
      {weightMode === "relative" ? (
        <div className="space-y-1.5">
          <p>
            <span className="text-base font-medium text-text-primary">목표 비중</span>
            <span className="ml-3 text-lg font-bold text-text-primary">주식 {stockRatio}%</span>
            <span className="mx-1.5 text-text-secondary">:</span>
            <span className="text-lg font-medium text-text-secondary">현금 {Number((100 - stockRatio).toFixed(2))}%</span>
          </p>
          <Slider
            id="pf-ratio"
            min={STOCK_RATIO_MIN}
            max={STOCK_RATIO_MAX}
            value={stockRatio}
            onChange={(e) => setStockRatio(Number(e.target.value))}
            onBlur={saveStockRatio}
          />
        </div>
      ) : (
        <div className="space-y-1">
          <p>
            <span className="text-base font-medium text-text-primary">목표 비중</span>
            <span className="ml-3 text-lg font-bold text-text-primary">주식 {targetStockRatio != null ? Number(targetStockRatio) : 0}%</span>
            <span className="mx-1.5 text-text-secondary">:</span>
            <span className="text-lg font-medium text-text-secondary">현금 {Number((100 - (targetStockRatio != null ? Number(targetStockRatio) : 0)).toFixed(2))}%</span>
          </p>
          <p className="text-xs text-text-secondary">
            개별 종목의 비중(%)을 입력하면 자동 계산됩니다.
          </p>
        </div>
      )}

      <div className="flex items-end gap-3">
        <div className="w-40 space-y-1">
          <Label htmlFor="pf-cash" className="text-base font-medium text-text-primary">현금 잔액</Label>
          <MoneyInput
            key={toNumber(portfolio.cashBalance)}
            id="pf-cash"
            value={toNumber(portfolio.cashBalance)}
            currency={portfolio.currency}
            onCommit={saveCash}
          />
        </div>
        <div className="w-16 space-y-1">
          <Label htmlFor="pf-threshold" className="text-base font-medium text-text-primary">임계치</Label>
          <div className="flex items-center gap-1">
            <Input
              key={portfolio.deviationThreshold}
              id="pf-threshold"
              type="number"
              inputMode="numeric"
              min={DEVIATION_THRESHOLD_MIN}
              max={DEVIATION_THRESHOLD_MAX}
              defaultValue={portfolio.deviationThreshold}
              onBlur={saveThreshold}
              className="px-1.5 text-center md:text-base"
            />
            <span className="shrink-0 text-sm text-text-secondary">%</span>
          </div>
        </div>
        {trailing}
      </div>
    </div>
  );
}

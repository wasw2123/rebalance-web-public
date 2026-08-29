import React from "react";
import type { PortfolioDetailResponse } from "@/types/api";
import { partitionHoldings } from "@/lib/holdings";
import { toNumber } from "@/lib/format";

export function StrategySummary({ portfolio }: { portfolio: PortfolioDetailResponse }) {
  const { active, longTerm } = partitionHoldings(portfolio.holdings);
  
  const satelliteValue = longTerm.reduce((sum, h) => sum + toNumber(h.currentValue ?? 0), 0);
  const coreValue = active.reduce((sum, h) => sum + toNumber(h.currentValue ?? 0), 0);
  const cashValue = toNumber(portfolio.cashBalance);
  const totalValue = toNumber(portfolio.totalValue);

  const corePct = totalValue > 0 ? (coreValue / totalValue) * 100 : 0;
  const satellitePct = totalValue > 0 ? (satelliteValue / totalValue) * 100 : 0;
  const cashPct = totalValue > 0 ? (cashValue / totalValue) * 100 : 0;

  const segments = [
    {
      id: "active",
      label: "리밸런싱 대상",
      actualPct: corePct,
      colorVar: "--chart-1",
    },
    {
      id: "excluded",
      label: "리밸런싱 제외",
      actualPct: satellitePct,
      colorVar: "--chart-4",
    },
    {
      id: "cash",
      label: "현금",
      actualPct: cashPct,
      colorVar: "--muted-foreground",
    },
  ].filter(s => s.actualPct > 0);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-card px-4 py-4 ring-1 ring-foreground/10">
      <div className="mb-5">
        <h2 className="font-semibold text-text-primary">자산 관리 요약</h2>
        <p className="mt-1 text-xs text-text-secondary">
          리밸런싱 대상 자산과 제외 자산의 비율입니다.
        </p>
      </div>

      {segments.length > 0 ? (
        <div className="flex flex-col gap-4">
          {/* 가로형 스택 바 차트 */}
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted/20">
            {segments.map((seg) => (
              <div
                key={seg.id}
                className="h-full transition-all duration-500"
                style={{
                  width: `${seg.actualPct}%`,
                  backgroundColor: `var(${seg.colorVar})`,
                }}
                title={`${seg.label}: ${Number(seg.actualPct.toFixed(2))}%`}
              />
            ))}
          </div>

          {/* 범례 (Legend) */}
          <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-sm">
            {segments.map((seg) => (
              <div key={seg.id} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: `var(${seg.colorVar})` }}
                  aria-hidden
                />
                <span className="text-text-primary">{seg.label}</span>
                <span className="font-semibold text-text-primary">
                  {Number(seg.actualPct.toFixed(2))}%
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="py-4 text-center text-sm text-text-secondary">자산이 없습니다.</div>
      )}
    </div>
  );
}

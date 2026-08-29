import { cn } from "@/lib/utils";

/** 0~100 범위로 클램프 (막대 밖으로 나가지 않게 한다). */
function clamp(pct: number): number {
  return Math.max(0, Math.min(100, pct));
}

/**
 * 목표 vs 실제 비중 막대 — 채움은 실제 비중, 세로 마커는 목표 비중.
 * 괴리 임계치 초과면 채움을 warning 색으로 강조한다. 순수 표시 컴포넌트(상태 없음).
 *
 * scaleMax: 막대 폭이 나타내는 최대 비중(기본 100=절대 %). 종목이 많아 개별 비중이
 * 작을 때, 그룹의 최대 비중에 맞춰 스케일을 줄이면 막대가 폭을 활용하고 목표↔실제
 * 간격이 잘 보인다(예: scaleMax=30이면 30%가 막대 끝).
 */
export function WeightBar({
  targetPct,
  actualPct,
  exceeded = false,
  scaleMax = 100,
}: {
  targetPct: number;
  actualPct: number;
  exceeded?: boolean;
  scaleMax?: number;
}) {
  const max = scaleMax > 0 ? scaleMax : 100;
  const toWidth = (pct: number) => clamp((pct / max) * 100);

  return (
    <div
      role="progressbar"
      aria-label="실제 비중"
      aria-valuenow={actualPct}
      aria-valuemin={0}
      aria-valuemax={max}
      className="relative h-2 w-full rounded-full bg-muted"
    >
      <div
        data-testid="weight-fill"
        className={cn(
          "h-full rounded-full transition-[width]",
          exceeded ? "bg-warning" : "bg-success",
        )}
        style={{ width: `${toWidth(actualPct)}%` }}
      />
      <span
        data-testid="weight-marker"
        aria-hidden
        className="absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded bg-text-primary"
        style={{ left: `${toWidth(targetPct)}%` }}
      />
    </div>
  );
}

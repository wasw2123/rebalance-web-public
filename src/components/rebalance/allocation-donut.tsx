/**
 * 자산 구성 도넛 차트 — 순수 SVG, 외부 차트 라이브러리 없음.
 * WeightBar와 동일한 패턴(순수 SVG/CSS, 추가 의존성 없음)으로 구현.
 *
 * 마지막 세그먼트는 누적 offset이 아니라 "360° - 이전 세그먼트 합"으로 채워
 * 부동소수 오차로 도넛이 닫히지 않는 문제를 방지.
 *
 * 접근성: SVG에 role="img" + aria-label, 개별 세그먼트는 aria-hidden.
 * 실제 수치는 범례 <ul>로 전달.
 */

export interface DonutSegment {
  id: string | number;
  label: string;
  /** 실제 비중 (%) */
  actualPct: number;
  /** 목표 비중 (%) — null이면 마커 없이 실제 비중만 표시 (장기보유·현금) */
  targetPct: number | null;
  /** CSS 변수명 (예: "--chart-1", "--muted-foreground") */
  colorVar: string;
}

const RADIUS = 54; // SVG viewBox 기준 반지름
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = 70; // viewBox 중앙 좌표
const STROKE_WIDTH = 18;
const GAP_STROKE = 2; // 세그먼트 간 gap (px) — 경계 구분

/**
 * 누적 pct(0~100)를 SVG 도넛 상의 각도(라디안)로 변환.
 * 12시 방향(top)이 0, 시계방향으로 증가.
 */
function pctToAngle(pct: number): number {
  return (pct / 100) * 2 * Math.PI - Math.PI / 2;
}

/** 각도(라디안) + 반지름 → SVG 좌표 */
function polarToCartesian(
  angle: number,
  r: number,
  cx = CENTER,
  cy = CENTER,
): { x: number; y: number } {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

export function AllocationDonut({ segments }: { segments: DonutSegment[] }) {
  // actualPct 합산: 부동소수 오차 보정을 위해 마지막 세그먼트는 나머지로 계산
  const totalPct = segments.reduce((sum, s) => sum + s.actualPct, 0) || 100;

  const segProps = segments.reduce<{ arr: { seg: DonutSegment; fillLen: number; gapLen: number; dashOffset: number }[]; cum: number }>(
    (acc, seg, i) => {
      const isLast = i === segments.length - 1;
      const segPct = isLast
        ? Math.max(0, totalPct - acc.cum)
        : Math.min(seg.actualPct, totalPct - acc.cum);

      const ratio = segPct / totalPct;
      const fillLen = Math.max(0, CIRCUMFERENCE * ratio - GAP_STROKE);
      const gapLen = CIRCUMFERENCE - fillLen;
      const offsetRatio = acc.cum / totalPct;
      const dashOffset = CIRCUMFERENCE * (1 - offsetRatio);

      acc.arr.push({ seg, fillLen, gapLen, dashOffset });
      acc.cum += segPct;
      return acc;
    },
    { arr: [], cum: 0 }
  ).arr;

  return (
    <div className="flex flex-col items-center gap-6">
      {/* 도넛 SVG */}
      <div className="flex shrink-0 justify-center">
        <svg
          role="img"
          aria-label="자산 구성 도넛 차트"
          viewBox="0 0 140 140"
          width={140}
          height={140}
          className="overflow-visible"
        >
          {/* 배경 트랙 */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={STROKE_WIDTH}
          />

          {segProps.map(({ seg, fillLen, gapLen, dashOffset }) => (
            <circle
              key={seg.id}
              aria-hidden
              cx={CENTER}
              cy={CENTER}
              r={RADIUS}
              fill="none"
              stroke={`var(${seg.colorVar})`}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={`${fillLen} ${gapLen}`}
              strokeDashoffset={dashOffset}
              style={{ transform: "rotate(-90deg)", transformOrigin: `${CENTER}px ${CENTER}px` }}
            />
          ))}

          {/* 목표 비중 마커(틱) — targetPct가 있는 세그먼트만 */}
          {(() => {
            const markers = segments.reduce<{ arr: React.ReactNode[]; cum: number }>(
              (acc, seg) => {
                const targetSize =
                  seg.targetPct != null
                    ? (seg.targetPct / totalPct) * 100
                    : (seg.actualPct / totalPct) * 100;

                const currentCumTarget = acc.cum + targetSize;
                
                if (seg.targetPct != null && seg.id !== "cash") {
                  const targetAngle = pctToAngle(currentCumTarget);
                  const innerR = RADIUS - 9;
                  const outerR = RADIUS + 9;
                  const inner = polarToCartesian(targetAngle, innerR);
                  const outer = polarToCartesian(targetAngle, outerR);

                  acc.arr.push(
                    <g key={`tick-${seg.id}`} data-testid="donut-tick" aria-hidden>
                      {/* 1. 흰색(전경색) 틱 라인 */}
                      <line
                        x1={inner.x}
                        y1={inner.y}
                        x2={outer.x}
                        y2={outer.y}
                        stroke="var(--foreground)"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                      />
                      {/* 2. 바깥쪽 끝에 자산 색상을 띠는 작은 동그라미 표식 */}
                      <circle
                        cx={outer.x}
                        cy={outer.y}
                        r={3.5}
                        fill={`var(${seg.colorVar})`}
                        stroke="var(--background)"
                        strokeWidth={1.5}
                      />
                    </g>
                  );
                }

                acc.cum = currentCumTarget;
                return acc;
              },
              { arr: [], cum: 0 }
            );
            return markers.arr;
          })()}
        </svg>
      </div>

      {/* 범례 */}
      <ul className="flex w-full flex-col gap-2.5">
        {segments.map((seg) => (
          <li key={seg.id} className="flex items-center gap-2 text-base">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: `var(${seg.colorVar})` }}
              aria-hidden
            />
            <span className="min-w-0 flex-1 truncate text-text-primary">{seg.label}</span>
            <span className="shrink-0 text-text-secondary">
              {Number(seg.actualPct.toFixed(2)).toString()}%
            </span>
            {seg.targetPct != null && (
              <span className="shrink-0 text-sm text-text-secondary">
                목표 {Number(seg.targetPct.toFixed(2)).toString()}%
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

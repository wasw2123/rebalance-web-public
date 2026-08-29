"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

import { WEIGHT_STEPS, WEIGHT_MAX } from "@/lib/validations/portfolio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** 현재 값의 스케일 인덱스. 스케일을 벗어난 값(직접 입력한 비정상값)은 최근접 칸으로 보정. */
function stepIndex(value: number): number {
  const exact = WEIGHT_STEPS.indexOf(value);
  if (exact >= 0) return exact;
  let best = 0;
  let bestDiff = Infinity;
  WEIGHT_STEPS.forEach((step, i) => {
    const diff = Math.abs(step - value);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  });
  return best;
}

/**
 * 가중치 입력 — 좌우 화살표로 유효 스케일(0.5·1·2·…·20)을 한 칸씩 이동하고,
 * 큰 값은 가운데 입력 필드에 정수로 직접 타이핑한다.
 *
 * `onChange`는 "확정된 값"에서만 발생한다: 화살표 클릭, 또는 입력 blur. 인라인 즉시
 * 저장(holding-row)·폼 상태(add-holding-form) 양쪽이 같은 시점 의미로 붙을 수 있게
 * 하기 위함이다. 입력은 비제어 상태로 타이핑을 로컬에서 추적하고, 외부 `value`가
 * 바뀌면 `key`로 다시 동기화한다.
 */
export function WeightPicker({
  value,
  onChange,
  id,
  ariaLabel,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const index = stepIndex(value);
  const canDecrease = index > 0;
  const canIncrease = index < WEIGHT_STEPS.length - 1;

  const move = (delta: number) => {
    const next = WEIGHT_STEPS[index + delta];
    if (next != null && next !== value) onChange(next);
  };

  const commit = (e: React.FocusEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    if (Number.isFinite(v) && v !== value) onChange(v);
  };

  return (
    <div className="inline-flex items-center gap-1">
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label="상대 비중 감소"
        disabled={disabled || !canDecrease}
        onClick={() => move(-1)}
      >
        <ChevronLeft className="size-4" />
      </Button>
      <Input
        key={value}
        id={id}
        type="number"
        inputMode="numeric"
        step={1}
        min={0}
        max={WEIGHT_MAX}
        defaultValue={value}
        disabled={disabled}
        onBlur={commit}
        aria-label={ariaLabel}
        className="h-8 w-12 px-1 text-center"
      />
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label="상대 비중 증가"
        disabled={disabled || !canIncrease}
        onClick={() => move(1)}
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}

"use client";

import { useState } from "react";

import { formatAmountInput } from "@/lib/format";
import type { Currency } from "@/types/api";
import { Input } from "@/components/ui/input";

const SYMBOL: Record<Currency, string> = { KRW: "₩", USD: "$" };

/**
 * 금액 입력창 — 통화 기호 + 천단위 구분으로 "얼마인지" 한눈에 보이게 한다.
 * type=number는 콤마를 못 넣으므로 type=text + formatAmountInput으로 표시하고,
 * 포커스를 벗어날 때(onBlur) 콤마를 떼어 숫자로 onCommit한다(min 미만은 저장 안 함).
 * 외부 value가 바뀌면 부모가 key로 리마운트해 동기화한다(다른 인라인 필드와 동일 패턴).
 */
export function MoneyInput({
  value,
  onCommit,
  currency,
  id,
  min = 0,
}: {
  value: number;
  onCommit: (value: number) => void;
  currency: Currency;
  id?: string;
  min?: number;
}) {
  const [text, setText] = useState(() => value.toLocaleString("en-US"));

  const commit = () => {
    const n = Number(text.replace(/,/g, ""));
    if (Number.isFinite(n) && n >= min) onCommit(n);
  };

  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-text-secondary"
      >
        {SYMBOL[currency]}
      </span>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        value={text}
        onChange={(e) => setText(formatAmountInput(e.target.value))}
        onBlur={commit}
        className="pl-7"
      />
    </div>
  );
}

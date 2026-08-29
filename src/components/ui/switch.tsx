import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * 토글 스위치 — 네이티브 input[type=checkbox] 기반(폼 연동·접근성 유지).
 * 투명 input을 스위치 전체에 오버레이해 클릭 영역을 확보하고, 트랙/노브는
 * peer 상태(peer-checked 등)로 표현한다. role="switch"로 ARIA 의미를 스위치로 승격한다.
 */
function Switch({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <span
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center",
        className,
      )}
    >
      <input
        type="checkbox"
        role="switch"
        data-slot="switch"
        className="peer absolute inset-0 z-10 m-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full bg-input transition-colors peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:opacity-50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-5"
      />
    </span>
  );
}

export { Switch };

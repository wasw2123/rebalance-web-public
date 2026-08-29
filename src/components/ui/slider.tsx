import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * 네이티브 range 슬라이더 래퍼 — 단일 값(0~100 비중 등)에 사용. RHF register 호환.
 */
function Slider({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type="range"
      data-slot="slider"
      className={cn(
        "w-full cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Slider };

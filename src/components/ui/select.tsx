import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * 네이티브 <select> 래퍼 — 적은 선택지(통화 등)에 사용. RHF register 호환.
 * 다부품 커스텀 셀렉트가 필요해지면 base-ui Select로 교체한다.
 */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30",
        className,
      )}
      {...props}
    />
  );
}

export { Select };

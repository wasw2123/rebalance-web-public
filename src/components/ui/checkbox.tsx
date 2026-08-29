import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * 체크박스 — 네이티브 input[type=checkbox] 기반.
 * React Hook Form의 register()와 직접 연동되고, label htmlFor로 접근성을 확보한다.
 */
function Checkbox({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type="checkbox"
      data-slot="checkbox"
      className={cn(
        "size-4 shrink-0 rounded border border-input accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Checkbox };

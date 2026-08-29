import * as React from "react";

import { cn } from "@/lib/utils";

/** 폼 입력 레이블 — htmlFor로 입력과 연결한다. */
function Label({ className, ...props }: React.ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "text-sm font-medium text-foreground select-none",
        className,
      )}
      {...props}
    />
  );
}

export { Label };

"use client";

import type React from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { InfoIcon } from "lucide-react";

import { cn } from "@/lib/utils";

function TooltipProvider({ children, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider {...props}>{children}</TooltipPrimitive.Provider>;
}

function TooltipRoot({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root {...props} />;
}

function TooltipTrigger({ className, ...props }: TooltipPrimitive.Trigger.Props) {
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      className={cn("outline-none", className)}
      {...props}
    />
  );
}

function TooltipPortal({ ...props }: TooltipPrimitive.Portal.Props) {
  return <TooltipPrimitive.Portal {...props} />;
}

function TooltipPositioner({ className, ...props }: TooltipPrimitive.Positioner.Props) {
  return (
    <TooltipPrimitive.Positioner
      data-slot="tooltip-positioner"
      sideOffset={8}
      className={cn("z-50", className)}
      {...props}
    />
  );
}

function TooltipContent({ className, ...props }: TooltipPrimitive.Popup.Props) {
  return (
    <TooltipPrimitive.Popup
      data-slot="tooltip-content"
      className={cn(
        "max-w-xs rounded-lg bg-popover px-3 py-2 text-xs text-popover-foreground ring-1 ring-foreground/10 shadow-sm",
        "duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className,
      )}
      {...props}
    />
  );
}

function TooltipArrow({ className, ...props }: TooltipPrimitive.Arrow.Props) {
  return (
    <TooltipPrimitive.Arrow
      data-slot="tooltip-arrow"
      className={cn("fill-popover drop-shadow-[0_1px_0_var(--ring)]", className)}
      {...props}
    />
  );
}

/** ⓘ 아이콘 버튼 + 텍스트 툴팁을 한 번에 렌더하는 편의 컴포넌트 */
function InfoTooltip({ content, className }: { content: React.ReactNode; className?: string }) {
  return (
    <TooltipRoot>
      <TooltipPrimitive.Trigger
        delay={0}
        closeOnClick={false}
        className={cn(
          "inline-flex cursor-default items-center justify-center rounded-full text-text-secondary outline-none transition-colors hover:text-text-primary focus-visible:text-text-primary",
          className,
        )}
      >
        <InfoIcon className="size-3.5" />
        <span className="sr-only">도움말</span>
      </TooltipPrimitive.Trigger>
      <TooltipPortal>
        <TooltipPositioner>
          <TooltipContent>{content}</TooltipContent>
        </TooltipPositioner>
      </TooltipPortal>
    </TooltipRoot>
  );
}

export {
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
  TooltipPortal,
  TooltipPositioner,
  TooltipContent,
  TooltipArrow,
  InfoTooltip,
};

import { cn } from "@/lib/utils";

/**
 * 괴리율 상태 뱃지 — normal(정상)=success, exceeded(초과)=warning.
 * UI_GUIDE 뱃지 스펙: bg-{color}/10 text-{color} rounded-full px-2 py-0.5 text-xs font-medium.
 */
export function DeviationBadge({
  exceeded,
  className,
}: {
  exceeded: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        exceeded
          ? "bg-warning/10 text-warning"
          : "bg-success/10 text-success",
        className,
      )}
    >
      {exceeded ? "초과" : "정상"}
    </span>
  );
}

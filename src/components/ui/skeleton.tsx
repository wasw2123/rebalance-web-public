import { cn } from "@/lib/utils";

/**
 * 스켈레톤 — 로딩 중 콘텐츠 자리를 차지하는 플레이스홀더.
 * UI_GUIDE 기준: `--muted` 토큰(스켈레톤 배경) + Tailwind 빌트인 `animate-pulse`.
 * (금지된 animate-bounce/animate-spin·커스텀 keyframe을 쓰지 않는다.)
 *
 * 크기·모양은 호출처에서 className(h-*, w-*, rounded-*)으로 지정한다.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}

export { Skeleton };

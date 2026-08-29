"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * 전역 에러 경계 — 렌더/데이터 단계의 예기치 못한 예외를 잡아 사용자에게 안내한다.
 * App Router 규약상 클라이언트 컴포넌트여야 하며 { error, unstable_retry }를 받는다.
 * Next 16.2의 unstable_retry는 reset과 달리 경계 자식을 재요청 후 리렌더하므로,
 * 일시적 데이터 오류에서 회복 가능성이 더 높다.
 */
export default function Error({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    // 운영에서는 모니터링 도구로 전송 (현재는 콘솔 기록)
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-lg font-medium text-text-primary">
        문제가 발생했습니다
      </h1>
      <p className="text-sm text-text-secondary">
        잠시 후 다시 시도해 주세요. 문제가 계속되면 고객센터로 문의해 주세요.
      </p>
      <Button onClick={() => unstable_retry()} className="mt-2">
        다시 시도
      </Button>
    </main>
  );
}

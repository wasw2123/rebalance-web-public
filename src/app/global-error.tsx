"use client";

import { useEffect } from "react";

/**
 * 최상위 에러 경계 — 루트 레이아웃(app/layout.tsx) 자체에서 발생한 오류를 잡는다.
 * error.tsx는 루트 레이아웃 위쪽을 감싸지 못하므로 global-error가 마지막 안전망이다.
 *
 * 활성화되면 루트 레이아웃을 대체하므로 자체 <html>/<body> 태그가 필수다.
 * (globals.css·폰트 변수가 적용되지 않을 수 있어 의존성 없는 인라인 마크업으로 둔다.)
 * 에러 경계는 클라이언트 컴포넌트여야 하며 metadata export는 지원되지 않는다.
 */
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ko">
      <body className="min-h-screen">
        <title>문제가 발생했습니다</title>
        <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
          <h1 className="text-lg font-medium text-text-primary">
            문제가 발생했습니다
          </h1>
          <p className="text-sm text-text-secondary">
            앱을 불러오는 중 오류가 발생했습니다. 다시 시도해 주세요.
          </p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            className="mt-2 inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/80"
          >
            다시 시도
          </button>
        </main>
      </body>
    </html>
  );
}

import { Suspense } from "react";

import { RecoverForm } from "./recover-form";

/**
 * 계정 복구 페이지. RecoverForm이 useSearchParams(?email=)로 이메일을 프리필하므로
 * Suspense 경계로 감싸 정적 렌더 디옵트를 막는다(Next.js 16).
 */
export default function RecoverPage() {
  return (
    <Suspense fallback={null}>
      <RecoverForm />
    </Suspense>
  );
}

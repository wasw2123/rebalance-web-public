import { Suspense } from "react";

import { LoginForm } from "./login-form";

/**
 * 로그인 페이지. LoginForm이 useSearchParams(?redirect=)를 사용하므로
 * Suspense 경계로 감싸 정적 렌더 디옵트를 막는다(Next.js 16).
 */
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

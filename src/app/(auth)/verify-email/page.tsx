import { Suspense } from "react";

import { VerifyEmailForm } from "./verify-email-form";

/** 이메일 인증 페이지. ?token= 프리필을 위해 useSearchParams를 Suspense로 감싼다. */
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}

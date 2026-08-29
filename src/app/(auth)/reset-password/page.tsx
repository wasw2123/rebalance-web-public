import { Suspense } from "react";

import { ResetPasswordForm } from "./reset-password-form";

/** 비밀번호 재설정 페이지. 메일 링크의 ?email=&token= 프리필을 위해 Suspense로 감싼다. */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}

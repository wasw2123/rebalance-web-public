/**
 * redirect 값이 같은 앱 내부의 상대 경로인지 검사한다 (open redirect 방지).
 * "//evil.com"(프로토콜-상대 URL)이나 "https://evil.com" 같은 외부 URL을 차단한다.
 */
function isSafeRedirect(redirect: string): boolean {
  return redirect.startsWith("/") && !redirect.startsWith("//");
}

/**
 * 로그인/소셜 인증 성공 후 이동 경로 결정 (순수 함수).
 *
 * 이메일·소셜 등 모든 인증 진입점이 동일 정책을 쓰도록 한곳에 모은다:
 *  - 미인증 계정 → 이메일 인증 화면으로 유도
 *  - 그 외 → 원래 가려던 곳(redirect, 내부 경로만 허용) 또는 기본 홈(/portfolios)
 */
export function resolvePostLoginPath(
  isVerified: boolean,
  redirect?: string | null,
): string {
  if (!isVerified) return "/verify-email";
  if (redirect && isSafeRedirect(redirect)) return redirect;
  return "/portfolios";
}

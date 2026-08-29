/**
 * 라우트 가드 판단 로직 (순수 함수) — proxy.ts(엣지)와 분리해 테스트 가능하게 둔다.
 *
 * 두 종류의 공개 라우트를 구분한다:
 *  - PUBLIC_PREFIXES: 미인증도 접근 가능(로그인 가드 면제)
 *  - AUTH_ENTRY_PREFIXES: 로그인 진입 화면 — 이미 로그인된 사용자는 /portfolios로 보냄
 *
 * verify-email/social/recover는 PUBLIC이지만 AUTH_ENTRY가 아니다:
 * 로그인했지만 미인증인 사용자가 이메일 인증 코드를 입력해야 하므로 튕기면 안 된다.
 */

/** 미인증 사용자도 접근 가능한 공개 경로 */
const PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/social",
  "/recover",
  "/legal",
];

/** 로그인 상태면 접근 불필요 → /portfolios로 리다이렉트할 진입 경로 */
const AUTH_ENTRY_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/**
 * 쿠키 플래그 기반 리다이렉트 대상을 결정한다.
 * @returns "/login" | "/portfolios" | null(통과)
 */
export function resolveRedirect(
  pathname: string,
  isAuthed: boolean,
): "/login" | "/portfolios" | null {
  // 루트(/) 진입점 — 로그인 상태면 /portfolios로 보낸다, 미인증이면 랜딩 페이지(null) 통과.
  if (pathname === "/") {
    return isAuthed ? "/portfolios" : null;
  }
  if (!isAuthed && !matchesPrefix(pathname, PUBLIC_PREFIXES)) {
    return "/login";
  }
  if (isAuthed && matchesPrefix(pathname, AUTH_ENTRY_PREFIXES)) {
    return "/portfolios";
  }
  return null;
}

import { NextResponse, type NextRequest } from "next/server";
import { AUTH_FLAG_COOKIE } from "@/lib/auth/constants";
import { resolveRedirect } from "@/lib/auth/route-guard";

/**
 * 라우트 보호 (Next.js 16 proxy 컨벤션, 구 middleware).
 *
 * 엣지에서 실행되어 localStorage를 못 읽으므로, 로그인 시 함께 심는 비민감
 * 플래그 쿠키(rb_auth=1)로 빠르게 리다이렉트만 판단한다. 실제 토큰 검증/갱신은
 * 클라이언트(authStore + (main) 가드)가 수행한다.
 * 판단 로직은 테스트 가능한 순수 함수(lib/auth/route-guard)로 분리했다.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isAuthed = req.cookies.get(AUTH_FLAG_COOKIE)?.value === "1";
  const target = resolveRedirect(pathname, isAuthed);

  if (target === "/login") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  if (target === "/portfolios") {
    const url = req.nextUrl.clone();
    url.pathname = "/portfolios";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};

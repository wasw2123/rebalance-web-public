/**
 * 인증 관련 공유 상수 (브라우저/엣지 양쪽에서 import 가능 — 순수 값만).
 */

/**
 * 라우트 가드용 비민감 인증 플래그 쿠키 이름.
 * 토큰은 localStorage에 두고, 이 쿠키(값 "1")만 middleware가 읽어 리다이렉트한다.
 * 실제 토큰 검증/갱신은 클라이언트가 담당한다.
 */
export const AUTH_FLAG_COOKIE = "rb_auth";

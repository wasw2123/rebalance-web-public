/**
 * 인증 API 함수 — `lib/api/client`의 api 래퍼 위에 인증 엔드포인트를 얇게 감싼다.
 *
 * auth 옵션 규칙 (출처: openapi security):
 *  - 로그인 전 공개 엔드포인트(login/register/social/forgot/reset)는 토큰이 없으므로
 *    `{ auth: false }`로 Authorization 주입을 끈다.
 *  - verify-email/resend-verification/logout은 **Bearer 필요** — 가입 직후 토큰을 가진
 *    로그인 상태에서 본인 계정에 대해 호출하므로 기본 auth(true)로 토큰을 첨부한다.
 */
import { api } from "@/lib/api/client";
import type {
  TokenResponse,
  LoginRequest,
  RegisterRequest,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  SocialLoginRequest,
  ChangePasswordRequest,
  DeleteAccountRequest,
  RecoverRequest,
  RecoverConfirmRequest,
  MessageResponse,
} from "@/types/api";

export function login(body: LoginRequest): Promise<TokenResponse> {
  return api.post<TokenResponse>("/auth/login", body, { auth: false });
}

export function register(body: RegisterRequest): Promise<TokenResponse> {
  return api.post<TokenResponse>("/auth/register", body, { auth: false });
}

export function verifyEmail(body: VerifyEmailRequest): Promise<MessageResponse> {
  // openapi: verify-email은 Bearer 필요 → 기본 auth(true)로 토큰 첨부
  return api.post<MessageResponse>("/auth/verify-email", body);
}

/** 인증 메일 재발송 (일 5회 제한은 백엔드에서 처리). 로그인 상태에서 호출. */
export function resendVerification(): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/resend-verification");
}

export function forgotPassword(
  body: ForgotPasswordRequest,
): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/forgot-password", body, {
    auth: false,
  });
}

export function resetPassword(
  body: ResetPasswordRequest,
): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/reset-password", body, {
    auth: false,
  });
}

export function socialLogin(body: SocialLoginRequest): Promise<TokenResponse> {
  return api.post<TokenResponse>("/auth/social", body, { auth: false });
}

/** 로그아웃 — refresh token 쿠키 무효화는 서버가 처리 (바디 없음). */
export function logout(): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/logout");
}

/* ── 계정 관리 (Phase 6) ─────────────────────────────────────── */

/** 비밀번호 변경 (로그인 상태, local 가입자). */
export function changePassword(
  body: ChangePasswordRequest,
): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/change-password", body);
}

/** 전체 기기 로그아웃 — 모든 refresh token 무효화 (로그인 상태, 바디 없음). */
export function logoutAll(): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/logout-all");
}

/** 회원탈퇴 신청 — local은 password, social은 providerToken으로 재인증. 14일 grace 시작. */
export function deleteAccount(
  body: DeleteAccountRequest,
): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/account/delete", body);
}

/** 계정 복구 1단계 — local에 이메일 복구 코드 발송 (비로그인). */
export function recoverRequest(
  body: RecoverRequest,
): Promise<MessageResponse> {
  return api.post<MessageResponse>("/auth/account/recover/request", body, {
    auth: false,
  });
}

/** 계정 복구 2단계 — code(local) 또는 providerToken(social)로 확정, 토큰 발급 (비로그인). */
export function recoverConfirm(
  body: RecoverConfirmRequest,
): Promise<TokenResponse> {
  return api.post<TokenResponse>("/auth/account/recover/confirm", body, {
    auth: false,
  });
}

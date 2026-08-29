/**
 * API 에러 코드 → 사용자 메시지 매핑.
 *
 * 백엔드는 `{ error: { code, message } }` 형태로 응답하며, 이미 한글 message를 담는다.
 * 다만 UX 일관성을 위해 주요 코드는 프론트에서 큐레이션한 문구로 덮어쓰고,
 * 매핑되지 않은 코드는 백엔드 message를 그대로 노출한다(둘 다 없으면 기본 문구).
 *
 * Phase 2에서 인증 범위, Phase 7에서 포트폴리오·종목·일반 코드까지 확장했다.
 * 에러 코드 출처: docs/backend/ARCHITECTURE.md "에러 코드" 표.
 */
import { ApiError } from "@/lib/api/client";

/** UI 분기(리다이렉트 등)에 사용하는 주요 인증 코드 상수 */
export const AUTH_ERROR_CODES = {
  INVALID_CREDENTIALS: "AUTH_INVALID_CREDENTIALS",
  ACCOUNT_LOCKED: "AUTH_ACCOUNT_LOCKED",
  PENDING_DELETION: "ACCOUNT_PENDING_DELETION",
  EMAIL_NOT_VERIFIED: "AUTH_EMAIL_NOT_VERIFIED",
  EMAIL_DUPLICATE: "AUTH_EMAIL_DUPLICATE",
  SOCIAL_EMAIL_CONFLICT: "AUTH_SOCIAL_EMAIL_CONFLICT",
  SOCIAL_TOKEN_INVALID: "AUTH_SOCIAL_TOKEN_INVALID",
  TERMS_NOT_AGREED: "AUTH_TERMS_NOT_AGREED",
  EMAIL_CODE_INVALID: "AUTH_EMAIL_CODE_INVALID",
  EMAIL_CODE_EXPIRED: "AUTH_EMAIL_CODE_EXPIRED",
  PASSWORD_RESET_EXPIRED: "AUTH_PASSWORD_RESET_EXPIRED",
  PASSWORD_SAME_AS_CURRENT: "AUTH_PASSWORD_SAME_AS_CURRENT",
  DAILY_LIMIT_EXCEEDED: "AUTH_DAILY_LIMIT_EXCEEDED",
  RATE_LIMITED: "GENERAL_RATE_LIMITED",
  TOKEN_EXPIRED: "AUTH_TOKEN_EXPIRED",
  TOKEN_INVALID: "AUTH_TOKEN_INVALID",
} as const;

/** 포트폴리오·보유 종목 관련 코드 상수 */
export const PORTFOLIO_ERROR_CODES = {
  NOT_FOUND: "PORTFOLIO_NOT_FOUND",
  HOLDING_NOT_FOUND: "PORTFOLIO_HOLDING_NOT_FOUND",
  ALREADY_EXISTS: "PORTFOLIO_ALREADY_EXISTS",
  HOLDING_DUPLICATE: "PORTFOLIO_HOLDING_DUPLICATE",
  CURRENCY_MISMATCH: "PORTFOLIO_CURRENCY_MISMATCH",
  HOLDING_LIMIT: "PORTFOLIO_HOLDING_LIMIT",
  EMPTY: "PORTFOLIO_EMPTY",
} as const;

/** 종목(자산) 관련 코드 상수 */
export const ASSET_ERROR_CODES = {
  NOT_FOUND: "ASSET_NOT_FOUND",
  INACTIVE: "ASSET_INACTIVE",
  PRICE_UNAVAILABLE: "ASSET_PRICE_UNAVAILABLE",
} as const;

/** 시스템·외부 연동 등 일반 코드 상수 */
export const GENERAL_ERROR_CODES = {
  INTERNAL_ERROR: "GENERAL_INTERNAL_ERROR",
  EXTERNAL_API_ERROR: "GENERAL_EXTERNAL_API_ERROR",
} as const;

const MESSAGES: Record<string, string> = {
  [AUTH_ERROR_CODES.INVALID_CREDENTIALS]:
    "이메일 또는 비밀번호가 일치하지 않습니다.",
  [AUTH_ERROR_CODES.ACCOUNT_LOCKED]:
    "로그인 5회 실패로 계정이 잠겼습니다. 15분 후 다시 시도하거나 비밀번호를 재설정해 주세요.",
  [AUTH_ERROR_CODES.PENDING_DELETION]:
    "탈퇴 신청된 계정입니다. 계정을 복구한 뒤 다시 로그인해 주세요.",
  [AUTH_ERROR_CODES.EMAIL_NOT_VERIFIED]:
    "이메일 인증이 필요합니다. 메일로 받은 인증을 완료해 주세요.",
  [AUTH_ERROR_CODES.EMAIL_DUPLICATE]: "이미 가입된 이메일입니다.",
  [AUTH_ERROR_CODES.SOCIAL_EMAIL_CONFLICT]:
    "해당 이메일로 가입된 다른 계정이 있습니다. 기존 방식으로 로그인해 주세요.",
  [AUTH_ERROR_CODES.SOCIAL_TOKEN_INVALID]:
    "소셜 로그인 인증에 실패했습니다. 다시 시도해 주세요.",
  [AUTH_ERROR_CODES.TERMS_NOT_AGREED]:
    "필수 약관에 동의해야 가입할 수 있습니다.",
  [AUTH_ERROR_CODES.EMAIL_CODE_INVALID]: "인증 코드가 올바르지 않습니다.",
  [AUTH_ERROR_CODES.EMAIL_CODE_EXPIRED]:
    "인증 코드가 만료되었습니다. 새 코드를 요청해 주세요.",
  [AUTH_ERROR_CODES.PASSWORD_RESET_EXPIRED]:
    "비밀번호 재설정 링크가 만료되었습니다. 다시 요청해 주세요.",
  [AUTH_ERROR_CODES.PASSWORD_SAME_AS_CURRENT]:
    "기존 비밀번호와 다른 비밀번호를 입력해 주세요.",
  [AUTH_ERROR_CODES.DAILY_LIMIT_EXCEEDED]:
    "일일 요청 한도를 초과했습니다. 내일 다시 시도해 주세요.",
  [AUTH_ERROR_CODES.RATE_LIMITED]:
    "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
  [AUTH_ERROR_CODES.TOKEN_EXPIRED]:
    "로그인이 만료되었습니다. 다시 로그인해 주세요.",
  [AUTH_ERROR_CODES.TOKEN_INVALID]:
    "인증 정보가 올바르지 않습니다. 다시 로그인해 주세요.",

  // 포트폴리오·보유 종목
  [PORTFOLIO_ERROR_CODES.NOT_FOUND]: "포트폴리오를 찾을 수 없습니다.",
  [PORTFOLIO_ERROR_CODES.HOLDING_NOT_FOUND]: "해당 종목을 찾을 수 없습니다.",
  [PORTFOLIO_ERROR_CODES.ALREADY_EXISTS]:
    "이미 해당 통화의 포트폴리오가 있습니다. 통화당 하나만 만들 수 있습니다.",
  [PORTFOLIO_ERROR_CODES.HOLDING_DUPLICATE]:
    "이미 추가된 종목입니다. 기존 종목을 수정해 주세요.",
  [PORTFOLIO_ERROR_CODES.CURRENCY_MISMATCH]:
    "포트폴리오 통화와 다른 종목은 추가할 수 없습니다.",
  [PORTFOLIO_ERROR_CODES.HOLDING_LIMIT]:
    "한 포트폴리오에 담을 수 있는 종목 수를 초과했습니다.",
  [PORTFOLIO_ERROR_CODES.EMPTY]:
    "보유 종목이 없습니다. 종목을 먼저 추가해 주세요.",

  // 종목(자산)
  [ASSET_ERROR_CODES.NOT_FOUND]:
    "종목을 찾을 수 없습니다. 티커를 다시 확인해 주세요.",
  [ASSET_ERROR_CODES.INACTIVE]:
    "거래가 중지된 종목입니다. 다른 종목을 선택해 주세요.",
  [ASSET_ERROR_CODES.PRICE_UNAVAILABLE]:
    "가격을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",

  // 일반·외부 연동
  [GENERAL_ERROR_CODES.INTERNAL_ERROR]:
    "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
  [GENERAL_ERROR_CODES.EXTERNAL_API_ERROR]:
    "외부 서비스 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.",
};

const DEFAULT_MESSAGE = "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";

/** 에러를 사용자에게 보여줄 한글 메시지로 변환한다. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return MESSAGES[error.code] ?? (error.message || DEFAULT_MESSAGE);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return DEFAULT_MESSAGE;
}

/** ApiError면 머신 판별용 코드를, 아니면 null을 반환한다(UI 분기용). */
export function getErrorCode(error: unknown): string | null {
  return error instanceof ApiError ? error.code : null;
}

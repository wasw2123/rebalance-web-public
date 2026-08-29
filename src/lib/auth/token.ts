/**
 * 토큰 관리 — localStorage 기반 access 토큰 저장 + 자동 갱신.
 *
 * refresh token은 서버가 HttpOnly 쿠키(__Secure-refresh_token, Path=/api/v1/auth)로
 * 발급/회전하므로 클라이언트는 이를 직접 저장하지 않는다(접근도 불가).
 * MVP 단순화로 access token은 localStorage에 저장한다(XSS 주의). 추가로 라우트
 * 가드용 비민감 플래그 쿠키(rb_auth=1)를 함께 set/clear하여, 엣지 middleware가
 * 빠르게 리다이렉트를 판단하게 한다(실제 토큰 검증/갱신은 클라이언트가 수행).
 *
 * 의존성 역전으로 API 클라이언트에 토큰 공급자와 401 갱신 핸들러를 등록(initTokenAuth).
 * 토큰 만료(401) → refreshAccessToken으로 1회 갱신 후 재시도(쿠키 기반, 바디 없음).
 * refresh 실패 → 토큰/쿠키 삭제 + onAuthExpired 콜백(강제 로그아웃).
 */

import {
  api,
  setAuthTokenProvider,
  setUnauthorizedHandler,
} from "@/lib/api/client";
import { AUTH_FLAG_COOKIE } from "@/lib/auth/constants";
import type { TokenResponse } from "@/types/api";

const ACCESS_TOKEN_KEY = "rb.accessToken";
const EXPIRES_AT_KEY = "rb.expiresAt";
/** 세션 만료(refresh 실패)로 강제 로그아웃됐음을 로그인 화면에 1회 알리기 위한 플래그 */
const SESSION_EXPIRED_KEY = "rb.sessionExpired";

/** refresh token 수명에 맞춘 플래그 쿠키 max-age (30일) */
const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const isBrowser = (): boolean => typeof window !== "undefined";

/* ── 라우트 가드용 플래그 쿠키 ─────────────────────────────── */

function setAuthFlagCookie(remember: boolean): void {
  if (!isBrowser()) return;
  // remember=true면 영구(refresh 수명), false면 세션 쿠키(브라우저 종료 시 만료)
  const maxAge = remember ? `; max-age=${AUTH_COOKIE_MAX_AGE}` : "";
  document.cookie = `${AUTH_FLAG_COOKIE}=1; path=/${maxAge}; samesite=lax`;
}

function clearAuthFlagCookie(): void {
  if (!isBrowser()) return;
  document.cookie = `${AUTH_FLAG_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

/* ── 저장 / 조회 / 삭제 ────────────────────────────────────── */

const TOKEN_KEYS = [ACCESS_TOKEN_KEY, EXPIRES_AT_KEY];

/** localStorage 우선, 없으면 sessionStorage에서 읽는다(현재 로그인 모드와 무관하게 조회). */
function readStorage(key: string): string | null {
  if (!isBrowser()) return null;
  return localStorage.getItem(key) ?? sessionStorage.getItem(key);
}

/**
 * 토큰 저장. remember=true면 localStorage(브라우저 종료 후에도 유지),
 * false면 sessionStorage(탭/브라우저 종료 시 삭제). 다른 저장소의 잔여 토큰은 정리한다.
 */
export function saveTokens(tokens: TokenResponse, remember = true): void {
  if (!isBrowser()) return;
  const primary = remember ? localStorage : sessionStorage;
  const secondary = remember ? sessionStorage : localStorage;
  for (const key of TOKEN_KEYS) secondary.removeItem(key);
  primary.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  primary.setItem(EXPIRES_AT_KEY, String(Date.now() + tokens.expiresIn * 1000));
  setAuthFlagCookie(remember);
}

export function getAccessToken(): string | null {
  return readStorage(ACCESS_TOKEN_KEY);
}

/** 현재 토큰이 localStorage에 있으면(=로그인 유지 모드) true. refresh 시 모드 보존용. */
function isPersistent(): boolean {
  return isBrowser() && localStorage.getItem(ACCESS_TOKEN_KEY) !== null;
}

/**
 * 라우트 가드용 플래그 쿠키(rb_auth) 존재 여부.
 * access token이 없을 때(새 브라우저 세션 등) 이 쿠키가 있으면 refresh token 쿠키도
 * 살아있을 가능성이 있으므로, hydrate에서 쿠키 기반 자동 로그인 복원을 시도할지 판단한다.
 */
export function hasAuthFlagCookie(): boolean {
  if (!isBrowser()) return false;
  return document.cookie
    .split("; ")
    .some((entry) => entry.startsWith(`${AUTH_FLAG_COOKIE}=`));
}

export function clearTokens(): void {
  if (!isBrowser()) return;
  for (const key of TOKEN_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  clearAuthFlagCookie();
}

function getExpiresAt(): number | null {
  const raw = readStorage(EXPIRES_AT_KEY);
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isNaN(parsed) ? null : parsed;
}

/** access token이 만료(또는 곧 만료)되었는지. skew만큼 여유를 둔다. */
export function isAccessTokenExpired(skewMs = 10_000): boolean {
  const expiresAt = getExpiresAt();
  if (expiresAt === null) return true;
  return Date.now() >= expiresAt - skewMs;
}

/* ── 강제 로그아웃 콜백 ────────────────────────────────────── */

let onAuthExpired: (() => void) | null = null;

/** refresh 실패 등으로 세션이 끝났을 때 호출할 콜백 등록 (authStore에서 사용). */
export function setOnAuthExpired(fn: () => void): void {
  onAuthExpired = fn;
}

// 의도적 로그아웃 중 발생하는 401/refresh 실패를 비자발적 세션 만료와 구분하기 위한 가드.
let loggingOut = false;

export function beginLogout(): void {
  loggingOut = true;
}

export function endLogout(): void {
  loggingOut = false;
}

function handleExpired(): void {
  clearTokens();
  // 다음 로그인 화면의 "세션 만료" 안내용 1회성 플래그. 의도적 로그아웃 중에는 만료가 아니다.
  if (isBrowser() && !loggingOut) {
    try {
      sessionStorage.setItem(SESSION_EXPIRED_KEY, "1");
    } catch {
      // sessionStorage 비가용(프라이빗 모드 등) 시 무시
    }
  }
  onAuthExpired?.();
}

/**
 * 세션 만료로 강제 로그아웃된 적이 있는지 읽고 즉시 비운다(1회성).
 * 로그인 화면에서 안내 메시지 노출 여부 판단에 사용.
 */
export function consumeSessionExpired(): boolean {
  if (!isBrowser()) return false;
  const expired = sessionStorage.getItem(SESSION_EXPIRED_KEY) === "1";
  if (expired) sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  return expired;
}

/* ── 토큰 갱신 ─────────────────────────────────────────────── */

let refreshInFlight: Promise<boolean> | null = null;

/**
 * refresh token으로 access token을 갱신한다. 동시 401에 대비해 in-flight 요청을
 * 공유한다. 성공 시 새 토큰 저장 후 true, 실패 시 토큰 삭제 + 콜백 후 false.
 */
export function refreshAccessToken(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = doRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function doRefresh(): Promise<boolean> {
  try {
    // refresh token은 HttpOnly 쿠키(__Secure-refresh_token)로 자동 전송되므로
    // 바디 없이 호출한다 (credentials: "include"는 client에서 설정).
    const tokens = await api.post<TokenResponse>(
      "/auth/refresh",
      {},
      { auth: false },
    );
    saveTokens(tokens, isPersistent());
    return true;
  } catch {
    handleExpired();
    return false;
  }
}

/* ── 초기화 ────────────────────────────────────────────────── */

let initialized = false;

/** API 클라이언트에 토큰 공급자와 401 갱신 핸들러를 등록한다. 앱 시작 시 1회 호출. */
export function initTokenAuth(): void {
  if (initialized) return;
  initialized = true;
  setAuthTokenProvider(getAccessToken);
  setUnauthorizedHandler(refreshAccessToken);
}

/**
 * 다른 탭에서의 로그아웃(토큰 삭제)을 감지해 이 탭 세션도 종료시킨다.
 * localStorage 변경만 탭 간 storage 이벤트로 전파되므로 "로그인 유지" 모드에서 동작한다.
 * 상태 반영은 기존 onAuthExpired 콜백(authStore가 등록)을 재사용한다.
 * @returns 리스너 해제 함수
 */
export function initCrossTabSync(): () => void {
  if (!isBrowser()) return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === ACCESS_TOKEN_KEY && e.newValue === null) {
      onAuthExpired?.();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

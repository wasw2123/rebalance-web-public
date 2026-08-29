/**
 * API 클라이언트 — 백엔드(`NEXT_PUBLIC_API_BASE_URL`) fetch 래퍼.
 *
 * 전송 계층만 담당한다. 토큰 저장/갱신은 알지 못하며, 인증 계층(lib/auth/token.ts)이
 * 의존성 역전으로 토큰 공급자와 401 핸들러를 주입한다. 이로써 client ↔ token
 * 순환참조를 피한다.
 */

import type { ErrorResponse } from "@/types/api";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

/** 백엔드 에러 봉투(`{ error: { code, message, details } }`)를 표현하는 예외 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown[] | null;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown[] | null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/* ── 의존성 역전: 인증 계층이 주입하는 훅 ─────────────────────── */

let getAuthToken: () => string | null = () => null;

/** 현재 access token을 반환하는 함수를 등록한다 (lib/auth/token.ts에서 호출). */
export function setAuthTokenProvider(fn: () => string | null): void {
  getAuthToken = fn;
}

let unauthorizedHandler: (() => Promise<boolean>) | null = null;

/**
 * 401 발생 시 호출할 갱신 핸들러를 등록한다.
 * true 반환 시 동일 요청을 1회 재시도한다 (lib/auth/token.ts에서 refresh 등록).
 */
export function setUnauthorizedHandler(fn: () => Promise<boolean>): void {
  unauthorizedHandler = fn;
}

/* ── 요청 ──────────────────────────────────────────────────── */

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  /** JSON 직렬화할 요청 본문 */
  body?: unknown;
  headers?: Record<string, string>;
  /** Authorization 헤더 주입 여부 (기본 true) */
  auth?: boolean;
  signal?: AbortSignal;
  /** @internal 401 재시도 중복 방지용 */
  _retry?: boolean;
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL 환경변수가 설정되지 않았습니다.");
  }

  const { method = "GET", body, headers = {}, auth = true, signal } = options;
  const finalHeaders: Record<string, string> = { ...headers };

  let serializedBody: string | undefined;
  if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
    serializedBody = JSON.stringify(body);
  }

  if (auth) {
    const token = getAuthToken();
    if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: finalHeaders,
    body: serializedBody,
    signal,
    // refresh token이 HttpOnly 쿠키(__Secure-refresh_token, Path=/api/v1/auth)로
    // 발급되므로, 해당 경로의 요청에서만 브라우저가 자동으로 쿠키를 첨부한다.
    credentials: "include",
  });

  // 401 → 등록된 갱신 핸들러로 1회 재시도
  if (res.status === 401 && auth && unauthorizedHandler && !options._retry) {
    const refreshed = await unauthorizedHandler();
    if (refreshed) {
      return apiFetch<T>(path, { ...options, _retry: true });
    }
  }

  if (!res.ok) {
    throw await toApiError(res);
  }

  // 204 No Content 또는 빈 본문
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? (JSON.parse(text) as T) : (undefined as T));
}

async function toApiError(res: Response): Promise<ApiError> {
  let code = "UNKNOWN_ERROR";
  let message = res.statusText || "요청에 실패했습니다.";
  let details: unknown[] | null | undefined;

  try {
    const data = (await res.json()) as ErrorResponse;
    if (data?.error) {
      code = data.error.code ?? code;
      message = data.error.message ?? message;
      details = data.error.details;
    }
  } catch {
    // JSON 파싱 실패 시 기본값 유지
  }

  return new ApiError(res.status, code, message, details);
}

/* ── 편의 메서드 ───────────────────────────────────────────── */

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
    apiFetch<T>(path, { ...options, method: "GET" }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => apiFetch<T>(path, { ...options, method: "POST", body }),
  patch: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => apiFetch<T>(path, { ...options, method: "PATCH", body }),
  put: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => apiFetch<T>(path, { ...options, method: "PUT", body }),
  delete: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, "method" | "body">,
  ) => apiFetch<T>(path, { ...options, method: "DELETE", body }),
};

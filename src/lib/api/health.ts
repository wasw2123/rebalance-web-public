/**
 * 헬스체크 — `GET /health`.
 *
 * 주의: /health는 서버 **루트**에 있고 /api/v1 하위가 아니다(openapi 기준).
 * 따라서 api 클라이언트(baseURL=.../api/v1)를 거치지 않고 origin + /health로 직접 호출한다.
 */

import type { HealthResponse } from "@/types/api";

function healthUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
  try {
    const { origin } = new URL(base);
    return `${origin}/health`;
  } catch {
    return "/health";
  }
}

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch(healthUrl());
  if (!res.ok) {
    throw new Error(`health check failed: ${res.status}`);
  }
  return res.json() as Promise<HealthResponse>;
}

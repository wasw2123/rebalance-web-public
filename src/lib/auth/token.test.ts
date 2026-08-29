import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// 전송 계층(client)을 가짜로 대체 — refresh 호출 계약만 검증한다.
vi.mock("@/lib/api/client", () => ({
  api: { post: vi.fn() },
  setAuthTokenProvider: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}));

import { api } from "@/lib/api/client";
import {
  saveTokens,
  getAccessToken,
  clearTokens,
  consumeSessionExpired,
  hasAuthFlagCookie,
  initCrossTabSync,
  refreshAccessToken,
  setOnAuthExpired,
  beginLogout,
  endLogout,
} from "@/lib/auth/token";

const TOKENS = {
  accessToken: "acc",
  refreshToken: null,
  tokenType: "Bearer",
  expiresIn: 900,
};

const KEY = "rb.accessToken";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe("saveTokens 저장소 선택 (로그인 유지)", () => {
  it("remember=true → localStorage에 저장한다", () => {
    saveTokens(TOKENS, true);
    expect(localStorage.getItem(KEY)).toBe("acc");
    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(getAccessToken()).toBe("acc");
  });

  it("remember=false → sessionStorage에 저장한다", () => {
    saveTokens(TOKENS, false);
    expect(sessionStorage.getItem(KEY)).toBe("acc");
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(getAccessToken()).toBe("acc");
  });

  it("모드 전환 시 이전 저장소의 토큰을 정리한다", () => {
    saveTokens(TOKENS, true);
    saveTokens(TOKENS, false);
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBe("acc");
  });

  it("clearTokens는 양쪽 저장소를 모두 비운다", () => {
    saveTokens(TOKENS, false);
    clearTokens();
    expect(getAccessToken()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });
});

describe("refreshAccessToken (쿠키 기반 갱신)", () => {
  beforeEach(() => {
    vi.mocked(api.post).mockReset();
  });

  it("/auth/refresh를 빈 바디로 호출한다 (refresh token은 쿠키로 전송됨)", async () => {
    vi.mocked(api.post).mockResolvedValue(TOKENS);
    const ok = await refreshAccessToken();
    expect(api.post).toHaveBeenCalledWith("/auth/refresh", {}, { auth: false });
    expect(ok).toBe(true);
  });

  it("실패 시 토큰을 정리하고 false를 반환한다", async () => {
    saveTokens(TOKENS, true);
    vi.mocked(api.post).mockRejectedValue(new Error("401"));
    const ok = await refreshAccessToken();
    expect(ok).toBe(false);
    expect(getAccessToken()).toBeNull();
  });

  it("(대조군) 가드 밖에서 refresh 실패는 '세션 만료' 플래그를 설정한다", async () => {
    vi.mocked(api.post).mockRejectedValue(new Error("401"));
    await refreshAccessToken();
    expect(consumeSessionExpired()).toBe(true);
  });

  it("의도적 로그아웃(beginLogout) 중 refresh 실패는 '세션 만료'로 표시하지 않는다", async () => {
    vi.mocked(api.post).mockRejectedValue(new Error("401"));
    beginLogout();
    await refreshAccessToken();
    endLogout();
    // 사용자가 직접 로그아웃했으므로 다음 로그인 화면에 만료 안내가 뜨면 안 된다.
    expect(consumeSessionExpired()).toBe(false);
  });
});

describe("hasAuthFlagCookie (rb_auth 플래그 쿠키)", () => {
  afterEach(() => {
    document.cookie = "rb_auth=; path=/; max-age=0";
  });

  it("쿠키가 없으면 false", () => {
    expect(hasAuthFlagCookie()).toBe(false);
  });

  it("쿠키가 있으면 true", () => {
    document.cookie = "rb_auth=1; path=/";
    expect(hasAuthFlagCookie()).toBe(true);
  });
});

describe("consumeSessionExpired (세션 만료 1회성 플래그)", () => {
  it("플래그가 없으면 false", () => {
    expect(consumeSessionExpired()).toBe(false);
  });

  it("플래그가 있으면 true를 반환하고 즉시 비운다", () => {
    sessionStorage.setItem("rb.sessionExpired", "1");
    expect(consumeSessionExpired()).toBe(true);
    expect(consumeSessionExpired()).toBe(false); // 1회성
  });
});

describe("initCrossTabSync (다중 탭 로그아웃 동기화)", () => {
  it("다른 탭에서 토큰 삭제 시 onAuthExpired를 호출한다", () => {
    const onExpired = vi.fn();
    setOnAuthExpired(onExpired);
    const cleanup = initCrossTabSync();

    window.dispatchEvent(
      new StorageEvent("storage", { key: "rb.accessToken", newValue: null }),
    );

    expect(onExpired).toHaveBeenCalledTimes(1);
    cleanup();
  });

  it("다른 키 변경에는 반응하지 않는다", () => {
    const onExpired = vi.fn();
    setOnAuthExpired(onExpired);
    const cleanup = initCrossTabSync();

    window.dispatchEvent(
      new StorageEvent("storage", { key: "other", newValue: null }),
    );

    expect(onExpired).not.toHaveBeenCalled();
    cleanup();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import type { UserResponse } from "@/types/api";

// 토큰 모듈 전체를 모킹(authStore가 import 시 setOnAuthExpired를 호출하므로 전부 제공).
vi.mock("@/lib/auth/token", () => ({
  clearTokens: vi.fn(),
  getAccessToken: vi.fn(() => null),
  hasAuthFlagCookie: vi.fn(() => false),
  isAccessTokenExpired: vi.fn(() => false),
  refreshAccessToken: vi.fn(() => Promise.resolve(true)),
  saveTokens: vi.fn(),
  initTokenAuth: vi.fn(),
  setOnAuthExpired: vi.fn(),
  beginLogout: vi.fn(),
  endLogout: vi.fn(),
}));

vi.mock("@/lib/api/auth", () => ({ logout: vi.fn(() => Promise.resolve()) }));
vi.mock("@/lib/api/users", () => ({ getCurrentUser: vi.fn() }));

import { useAuthStore } from "@/stores/authStore";
import { logout as apiLogout } from "@/lib/api/auth";
import { getCurrentUser } from "@/lib/api/users";
import {
  clearTokens,
  getAccessToken,
  hasAuthFlagCookie,
  refreshAccessToken,
} from "@/lib/auth/token";

const USER = {
  id: "1",
  email: "a@b.com",
  displayName: "",
  authProvider: "local",
  isVerified: true,
  createdAt: "",
} as UserResponse;

beforeEach(() => {
  vi.mocked(apiLogout).mockClear();
  vi.mocked(clearTokens).mockClear();
  vi.mocked(getAccessToken).mockReturnValue(null);
  vi.mocked(hasAuthFlagCookie).mockReturnValue(false);
  vi.mocked(refreshAccessToken).mockResolvedValue(true);
  vi.mocked(getCurrentUser).mockReset();
  useAuthStore.setState({ user: USER, isAuthenticated: true, hydrated: false });
});

describe("authStore.logout", () => {
  it("apiLogout 호출 후 토큰/상태를 정리한다", async () => {
    await useAuthStore.getState().logout();
    expect(apiLogout).toHaveBeenCalledWith();
    expect(clearTokens).toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("apiLogout이 실패해도 로컬 정리는 수행한다", async () => {
    vi.mocked(apiLogout).mockRejectedValueOnce(new Error("network"));
    await useAuthStore.getState().logout();
    expect(clearTokens).toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});

describe("authStore.hydrate (access token 없음)", () => {
  it("rb_auth 쿠키가 없으면 refresh를 시도하지 않고 미인증 처리한다", async () => {
    vi.mocked(hasAuthFlagCookie).mockReturnValue(false);
    await useAuthStore.getState().hydrate();
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().hydrated).toBe(true);
  });

  it("rb_auth 쿠키가 있으면 refresh 후 사용자 정보로 자동 로그인을 복원한다", async () => {
    vi.mocked(hasAuthFlagCookie).mockReturnValue(true);
    vi.mocked(refreshAccessToken).mockResolvedValue(true);
    vi.mocked(getCurrentUser).mockResolvedValue(USER);

    await useAuthStore.getState().hydrate();

    expect(refreshAccessToken).toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(useAuthStore.getState().user).toEqual(USER);
    expect(useAuthStore.getState().hydrated).toBe(true);
  });

  it("rb_auth 쿠키가 있어도 refresh가 실패하면 미인증 처리한다", async () => {
    vi.mocked(hasAuthFlagCookie).mockReturnValue(true);
    vi.mocked(refreshAccessToken).mockResolvedValue(false);

    await useAuthStore.getState().hydrate();

    expect(getCurrentUser).not.toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });

  it("refresh는 성공했지만 /users/me가 실패하면 토큰을 정리하고 미인증 처리한다", async () => {
    vi.mocked(hasAuthFlagCookie).mockReturnValue(true);
    vi.mocked(refreshAccessToken).mockResolvedValue(true);
    vi.mocked(getCurrentUser).mockRejectedValue(new Error("network"));

    await useAuthStore.getState().hydrate();

    expect(clearTokens).toHaveBeenCalled();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().user).toBeNull();
  });
});

/**
 * 인증 스토어 (Zustand) — 전역 로그인 상태와 사용자 프로필.
 *
 * 토큰 자체는 lib/auth/token.ts(localStorage)가 소유하고, 이 스토어는 파생 상태
 * (user, isAuthenticated)와 앱 시작 시 복원(hydrate)을 담당한다.
 *
 * - hydrate: 앱 부팅 시 1회. 토큰이 있으면 /users/me로 사용자 복원.
 *   토큰이 없어도 rb_auth 쿠키가 있으면 refresh로 자동 로그인 복원을 시도한다.
 * - login: 토큰 저장 후 사용자 로드 (Phase 2 로그인에서 사용).
 * - logout: 토큰 삭제 + 상태 초기화.
 * - hydrated 플래그: 라우트 가드가 깜빡임 없이 판단하도록 복원 완료 여부를 노출.
 */

import { create } from "zustand";
import { getCurrentUser } from "@/lib/api/users";
import { logout as apiLogout } from "@/lib/api/auth";
import {
  beginLogout,
  clearTokens,
  endLogout,
  getAccessToken,
  hasAuthFlagCookie,
  initTokenAuth,
  isAccessTokenExpired,
  refreshAccessToken,
  saveTokens,
  setOnAuthExpired,
} from "@/lib/auth/token";
import type { TokenResponse, UserResponse } from "@/types/api";

interface AuthState {
  user: UserResponse | null;
  isAuthenticated: boolean;
  /** hydrate 완료 여부 (라우트 가드 깜빡임 방지) */
  hydrated: boolean;
  hydrate: () => Promise<void>;
  login: (tokens: TokenResponse, remember?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: UserResponse | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  hydrated: false,

  hydrate: async () => {
    // /me 호출 전에 토큰 공급자/401 핸들러가 client에 등록되도록 보장 (idempotent)
    initTokenAuth();

    const token = getAccessToken();
    if (!token) {
      // access token이 없어도 rb_auth 플래그 쿠키가 살아있으면(새 브라우저 세션 등)
      // refresh token 쿠키로 자동 로그인 복원을 1회 시도한다.
      if (hasAuthFlagCookie()) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
          try {
            const user = await getCurrentUser();
            set({ user, isAuthenticated: true, hydrated: true });
            return;
          } catch {
            clearTokens();
          }
        }
      }
      set({ user: null, isAuthenticated: false, hydrated: true });
      return;
    }

    if (isAccessTokenExpired()) {
      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        set({ user: null, isAuthenticated: false, hydrated: true });
        return;
      }
    }

    try {
      const user = await getCurrentUser();
      set({ user, isAuthenticated: true, hydrated: true });
    } catch {
      clearTokens();
      set({ user: null, isAuthenticated: false, hydrated: true });
    }
  },

  login: async (tokens, remember = true) => {
    saveTokens(tokens, remember);
    const user = await getCurrentUser();
    set({ user, isAuthenticated: true });
  },

  logout: async () => {
    // 가드: 이 구간의 401/refresh 실패가 "세션 만료"로 오인되지 않게 한다.
    beginLogout();
    try {
      // 서버 세션(refresh token 쿠키) 무효화는 best-effort — 실패해도 로컬 정리는 항상 수행.
      try {
        await apiLogout();
      } catch {
        // 네트워크 등 실패 무시: 로컬 토큰/상태는 아래에서 정리한다.
      }
      clearTokens();
      set({ user: null, isAuthenticated: false });
    } finally {
      endLogout();
    }
  },

  setUser: (user) => set({ user, isAuthenticated: user !== null }),
}));

// refresh 실패 등 강제 로그아웃 시 스토어 상태 동기화
setOnAuthExpired(() => {
  useAuthStore.setState({ user: null, isAuthenticated: false });
});

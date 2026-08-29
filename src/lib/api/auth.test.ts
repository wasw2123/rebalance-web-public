import { describe, it, expect, vi, beforeEach } from "vitest";

// 전송 계층(client)을 가짜로 대체 — 네트워크 없이 호출 계약만 검증한다.
vi.mock("@/lib/api/client", () => ({
  api: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({})),
    patch: vi.fn(() => Promise.resolve({})),
    put: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve({})),
  },
}));

import { api } from "@/lib/api/client";
import {
  login,
  register,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  socialLogin,
  logout,
  changePassword,
  logoutAll,
  deleteAccount,
  recoverRequest,
  recoverConfirm,
} from "./auth";

const post = vi.mocked(api.post);

beforeEach(() => {
  post.mockClear();
});

describe("인증 API 함수", () => {
  it("login → POST /auth/login (인증 없이)", () => {
    login({ email: "a@b.com", password: "pw" });
    expect(post).toHaveBeenCalledWith(
      "/auth/login",
      { email: "a@b.com", password: "pw" },
      { auth: false },
    );
  });

  it("register → POST /auth/register (인증 없이)", () => {
    const body = {
      email: "a@b.com",
      password: "abcd1234",
      agreedTerms: true,
      agreedPrivacy: true,
    };
    register(body);
    expect(post).toHaveBeenCalledWith("/auth/register", body, { auth: false });
  });

  it("verifyEmail → POST /auth/verify-email (인증 필요, 토큰 바디)", () => {
    verifyEmail({ token: "tok" });
    // openapi: verify-email은 Bearer 필요 → auth 헤더 주입(기본 auth:true)
    expect(post).toHaveBeenCalledWith("/auth/verify-email", { token: "tok" });
  });

  it("resendVerification → POST /auth/resend-verification (인증 필요, 바디 없음)", () => {
    resendVerification();
    expect(post).toHaveBeenCalledWith("/auth/resend-verification");
  });

  it("forgotPassword → POST /auth/forgot-password (인증 없이)", () => {
    forgotPassword({ email: "a@b.com" });
    expect(post).toHaveBeenCalledWith(
      "/auth/forgot-password",
      { email: "a@b.com" },
      { auth: false },
    );
  });

  it("resetPassword → POST /auth/reset-password (인증 없이)", () => {
    const body = { email: "a@b.com", token: "tok", newPassword: "abcd1234" };
    resetPassword(body);
    expect(post).toHaveBeenCalledWith("/auth/reset-password", body, {
      auth: false,
    });
  });

  it("socialLogin → POST /auth/social (인증 없이)", () => {
    const body = {
      provider: "kakao" as const,
      idToken: "t",
      agreedTerms: true,
      agreedPrivacy: true,
    };
    socialLogin(body);
    expect(post).toHaveBeenCalledWith("/auth/social", body, { auth: false });
  });

  it("logout → POST /auth/logout (인증 필요, 바디 없음)", () => {
    logout();
    expect(post).toHaveBeenCalledWith("/auth/logout");
  });

  it("changePassword → POST /auth/change-password (인증 필요, 바디)", () => {
    const body = { currentPassword: "old", newPassword: "newpass1" };
    changePassword(body);
    expect(post).toHaveBeenCalledWith("/auth/change-password", body);
  });

  it("logoutAll → POST /auth/logout-all (인증 필요, 바디 없음)", () => {
    logoutAll();
    expect(post).toHaveBeenCalledWith("/auth/logout-all");
  });

  it("deleteAccount → POST /auth/account/delete (인증 필요, 재인증 바디)", () => {
    deleteAccount({ password: "pw" });
    expect(post).toHaveBeenCalledWith("/auth/account/delete", {
      password: "pw",
    });
  });

  it("recoverRequest → POST /auth/account/recover/request (인증 없이)", () => {
    recoverRequest({ email: "a@b.com" });
    expect(post).toHaveBeenCalledWith(
      "/auth/account/recover/request",
      { email: "a@b.com" },
      { auth: false },
    );
  });

  it("recoverConfirm → POST /auth/account/recover/confirm (인증 없이)", () => {
    const body = { email: "a@b.com", code: "123456" };
    recoverConfirm(body);
    expect(post).toHaveBeenCalledWith(
      "/auth/account/recover/confirm",
      body,
      { auth: false },
    );
  });
});

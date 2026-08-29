import { describe, it, expect } from "vitest";
import { resolveRedirect } from "./route-guard";

describe("resolveRedirect", () => {
  it("미인증 + 보호 라우트 → /login", () => {
    expect(resolveRedirect("/portfolios", false)).toBe("/login");
  });

  it("미인증 + 공개 라우트 → 통과(null)", () => {
    expect(resolveRedirect("/login", false)).toBeNull();
    expect(resolveRedirect("/verify-email", false)).toBeNull();
  });

  it("로그인 + 인증 진입 라우트 → /portfolios로 돌려보냄", () => {
    expect(resolveRedirect("/login", true)).toBe("/portfolios");
    expect(resolveRedirect("/register", true)).toBe("/portfolios");
    expect(resolveRedirect("/forgot-password", true)).toBe("/portfolios");
    expect(resolveRedirect("/reset-password", true)).toBe("/portfolios");
  });

  it("로그인 + verify-email → 통과(null) — 미인증 사용자가 코드 입력 가능해야 함", () => {
    expect(resolveRedirect("/verify-email", true)).toBeNull();
  });

  it("로그인 + social/recover → 통과(null)", () => {
    expect(resolveRedirect("/social/callback", true)).toBeNull();
    expect(resolveRedirect("/recover", true)).toBeNull();
  });

  it("약관 페이지(/legal/*)는 미인증·로그인 모두 통과(null)", () => {
    expect(resolveRedirect("/legal/terms", false)).toBeNull();
    expect(resolveRedirect("/legal/privacy", true)).toBeNull();
  });

  it("로그인 + 보호 라우트 → 통과(null)", () => {
    expect(resolveRedirect("/portfolios", true)).toBeNull();
  });

  it("루트(/)는 랜딩 페이지이다 — 미인증 통과(null), 로그인 시 /portfolios", () => {
    expect(resolveRedirect("/", false)).toBeNull();
    expect(resolveRedirect("/", true)).toBe("/portfolios");
  });
});

import { describe, it, expect } from "vitest";
import { resolvePostLoginPath } from "./post-login";

describe("resolvePostLoginPath", () => {
  it("미인증 계정은 redirect 여부와 무관하게 /verify-email", () => {
    expect(resolvePostLoginPath(false, "/portfolios/1")).toBe("/verify-email");
    expect(resolvePostLoginPath(false, null)).toBe("/verify-email");
  });

  it("인증 + redirect 있으면 원래 가려던 곳", () => {
    expect(resolvePostLoginPath(true, "/portfolios/1")).toBe("/portfolios/1");
  });

  it("인증 + redirect 없으면 기본 홈(/portfolios)", () => {
    expect(resolvePostLoginPath(true, null)).toBe("/portfolios");
    expect(resolvePostLoginPath(true)).toBe("/portfolios");
  });

  it("redirect가 외부 절대 URL이면 무시하고 기본 홈으로 이동한다 (open redirect 방지)", () => {
    expect(resolvePostLoginPath(true, "https://evil.com")).toBe("/portfolios");
    expect(resolvePostLoginPath(true, "http://evil.com/path")).toBe(
      "/portfolios",
    );
  });

  it("redirect가 프로토콜-상대 URL(//)이면 무시하고 기본 홈으로 이동한다", () => {
    expect(resolvePostLoginPath(true, "//evil.com")).toBe("/portfolios");
  });
});

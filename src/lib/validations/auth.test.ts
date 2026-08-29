import { describe, it, expect } from "vitest";
import {
  loginSchema,
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./auth";

/** 비밀번호 정책: 8~72자, 대/소/숫자/특수 중 2종류 이상 (docs/backend/ARCHITECTURE.md) */
describe("loginSchema", () => {
  it("유효한 이메일/비밀번호를 통과시킨다", () => {
    const r = loginSchema.safeParse({ email: "a@b.com", password: "x" });
    expect(r.success).toBe(true);
  });

  it("잘못된 이메일을 거부한다", () => {
    const r = loginSchema.safeParse({ email: "not-email", password: "x" });
    expect(r.success).toBe(false);
  });

  it("빈 비밀번호를 거부한다", () => {
    const r = loginSchema.safeParse({ email: "a@b.com", password: "" });
    expect(r.success).toBe(false);
  });
});

describe("registerSchema 비밀번호 정책", () => {
  const base = { email: "a@b.com", agreedTerms: true, agreedPrivacy: true };

  it("8자 미만을 거부한다", () => {
    expect(
      registerSchema.safeParse({ ...base, password: "Ab1" }).success,
    ).toBe(false);
  });

  it("72자 초과를 거부한다", () => {
    expect(
      registerSchema.safeParse({ ...base, password: "a1".repeat(40) }).success,
    ).toBe(false); // 80자
  });

  it("문자 1종류만(소문자만)이면 거부한다", () => {
    expect(
      registerSchema.safeParse({ ...base, password: "abcdefgh" }).success,
    ).toBe(false);
  });

  it("2종류 조합(소문자+숫자)이면 통과한다", () => {
    expect(
      registerSchema.safeParse({
        ...base,
        password: "abcd1234",
        confirmPassword: "abcd1234",
      }).success,
    ).toBe(true);
  });

  it("비밀번호 확인이 일치하지 않으면 거부한다", () => {
    expect(
      registerSchema.safeParse({
        ...base,
        password: "abcd1234",
        confirmPassword: "abcd9999",
      }).success,
    ).toBe(false);
  });
});

describe("registerSchema 동의", () => {
  const validPw = "abcd1234";

  it("약관 미동의를 거부한다", () => {
    const r = registerSchema.safeParse({
      email: "a@b.com",
      password: validPw,
      agreedTerms: false,
      agreedPrivacy: true,
    });
    expect(r.success).toBe(false);
  });

  it("개인정보 미동의를 거부한다", () => {
    const r = registerSchema.safeParse({
      email: "a@b.com",
      password: validPw,
      agreedTerms: true,
      agreedPrivacy: false,
    });
    expect(r.success).toBe(false);
  });

  it("필수 동의 충족 시 마케팅 동의 없이도 통과한다", () => {
    const r = registerSchema.safeParse({
      email: "a@b.com",
      password: validPw,
      confirmPassword: validPw,
      agreedTerms: true,
      agreedPrivacy: true,
    });
    expect(r.success).toBe(true);
  });
});

describe("forgotPasswordSchema", () => {
  it("유효한 이메일을 통과시킨다", () => {
    expect(forgotPasswordSchema.safeParse({ email: "a@b.com" }).success).toBe(
      true,
    );
  });
  it("잘못된 이메일을 거부한다", () => {
    expect(forgotPasswordSchema.safeParse({ email: "x" }).success).toBe(false);
  });
});

describe("resetPasswordSchema", () => {
  it("email+token+정책 충족 비밀번호를 통과시킨다", () => {
    const r = resetPasswordSchema.safeParse({
      email: "a@b.com",
      token: "tok",
      newPassword: "abcd1234",
      confirmPassword: "abcd1234",
    });
    expect(r.success).toBe(true);
  });

  it("비밀번호 확인이 일치하지 않으면 거부한다", () => {
    const r = resetPasswordSchema.safeParse({
      email: "a@b.com",
      token: "tok",
      newPassword: "abcd1234",
      confirmPassword: "abcd9999",
    });
    expect(r.success).toBe(false);
  });
  it("토큰이 없으면 거부한다", () => {
    const r = resetPasswordSchema.safeParse({
      email: "a@b.com",
      token: "",
      newPassword: "abcd1234",
    });
    expect(r.success).toBe(false);
  });
  it("정책 미달 비밀번호를 거부한다", () => {
    const r = resetPasswordSchema.safeParse({
      email: "a@b.com",
      token: "tok",
      newPassword: "abcdefgh",
    });
    expect(r.success).toBe(false);
  });
});

describe("verifyEmailSchema", () => {
  it("토큰이 있으면 통과한다", () => {
    expect(verifyEmailSchema.safeParse({ token: "tok" }).success).toBe(true);
  });
  it("빈 토큰을 거부한다", () => {
    expect(verifyEmailSchema.safeParse({ token: "" }).success).toBe(false);
  });
});

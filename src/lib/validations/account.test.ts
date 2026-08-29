import { describe, it, expect } from "vitest";

import {
  changePasswordSchema,
  displayNameSchema,
  recoverSchema,
  recoverConfirmSchema,
} from "./account";

describe("changePasswordSchema", () => {
  it("현재·새·확인이 정상이면 통과", () => {
    const r = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword: "Newpass1!",
      confirmPassword: "Newpass1!",
    });
    expect(r.success).toBe(true);
  });

  it("새 비밀번호 확인이 불일치면 실패", () => {
    const r = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword: "Newpass1!",
      confirmPassword: "Other1!aa",
    });
    expect(r.success).toBe(false);
  });

  it("새 비밀번호가 정책(8자/2종류) 미달이면 실패", () => {
    const r = changePasswordSchema.safeParse({
      currentPassword: "oldpass1",
      newPassword: "Ab1",
      confirmPassword: "Ab1",
    });
    expect(r.success).toBe(false);
  });

  it("새 비밀번호가 현재와 같으면 실패", () => {
    const r = changePasswordSchema.safeParse({
      currentPassword: "Samepass1",
      newPassword: "Samepass1",
      confirmPassword: "Samepass1",
    });
    expect(r.success).toBe(false);
  });
});

describe("displayNameSchema", () => {
  it("1~50자면 통과", () => {
    expect(displayNameSchema.safeParse({ displayName: "홍길동" }).success).toBe(
      true,
    );
  });

  it("빈 문자열이면 실패", () => {
    expect(displayNameSchema.safeParse({ displayName: "" }).success).toBe(false);
  });

  it("51자면 실패", () => {
    expect(
      displayNameSchema.safeParse({ displayName: "a".repeat(51) }).success,
    ).toBe(false);
  });
});

describe("recoverSchema / recoverConfirmSchema", () => {
  it("recoverSchema는 이메일을 정규화(trim·소문자)한다", () => {
    const r = recoverSchema.safeParse({ email: "  A@B.COM " });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("a@b.com");
  });

  it("recoverConfirmSchema는 6자리 숫자 코드를 통과시킨다", () => {
    expect(
      recoverConfirmSchema.safeParse({ email: "a@b.com", code: "123456" })
        .success,
    ).toBe(true);
  });

  it("recoverConfirmSchema는 자릿수가 틀린 코드를 거부한다", () => {
    expect(
      recoverConfirmSchema.safeParse({ email: "a@b.com", code: "12" }).success,
    ).toBe(false);
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
}));

const resetPassword = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  resetPassword: (...a: unknown[]) => resetPassword(...a),
}));

import { ResetPasswordForm } from "./reset-password-form";

beforeEach(() => {
  replace.mockClear();
  resetPassword.mockReset();
  resetPassword.mockResolvedValue({ message: "ok" });
});

async function fillAll(
  user: ReturnType<typeof userEvent.setup>,
  newPassword: string,
) {
  await user.type(screen.getByLabelText("이메일"), "user@example.com");
  await user.type(screen.getByLabelText("인증 토큰"), "tok");
  await user.type(screen.getByLabelText("새 비밀번호"), newPassword);
  await user.type(screen.getByLabelText("새 비밀번호 확인"), newPassword);
}

describe("ResetPasswordForm", () => {
  it("정책 미달 비밀번호면 resetPassword를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm />);
    await fillAll(user, "abcdefgh"); // 1종류
    await user.click(screen.getByRole("button", { name: "비밀번호 변경" }));
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("정상 입력 시 resetPassword 호출 + /login 이동", async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm />);
    await fillAll(user, "abcd1234");
    await user.click(screen.getByRole("button", { name: "비밀번호 변경" }));

    expect(resetPassword).toHaveBeenCalledWith({
      email: "user@example.com",
      token: "tok",
      newPassword: "abcd1234",
    });
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("비밀번호 확인 불일치 시 resetPassword를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.type(screen.getByLabelText("인증 토큰"), "tok");
    await user.type(screen.getByLabelText("새 비밀번호"), "abcd1234");
    await user.type(screen.getByLabelText("새 비밀번호 확인"), "abcd9999");
    await user.click(screen.getByRole("button", { name: "비밀번호 변경" }));
    expect(resetPassword).not.toHaveBeenCalled();
  });
});

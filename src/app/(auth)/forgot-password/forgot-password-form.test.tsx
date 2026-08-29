import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const forgotPassword = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  forgotPassword: (...a: unknown[]) => forgotPassword(...a),
}));

import { ForgotPasswordForm } from "./forgot-password-form";

beforeEach(() => {
  forgotPassword.mockReset();
  forgotPassword.mockResolvedValue({ message: "ok" });
});

describe("ForgotPasswordForm", () => {
  it("잘못된 이메일이면 forgotPassword를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("이메일"), "nope");
    await user.click(screen.getByRole("button", { name: "재설정 메일 받기" }));
    expect(forgotPassword).not.toHaveBeenCalled();
  });

  it("유효 이메일 제출 시 forgotPassword 호출 + 중립 안내를 보여준다", async () => {
    const user = userEvent.setup();
    render(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.click(screen.getByRole("button", { name: "재설정 메일 받기" }));

    expect(forgotPassword).toHaveBeenCalledWith({ email: "user@example.com" });
    expect(await screen.findByRole("status")).toBeInTheDocument();

    // 코드 입력 화면(/reset-password)으로 가는 동선 + 이메일 프리필 전달
    const link = screen.getByRole("link", { name: "재설정 코드 입력하기" });
    expect(link).toHaveAttribute(
      "href",
      "/reset-password?email=user%40example.com",
    );
  });
});

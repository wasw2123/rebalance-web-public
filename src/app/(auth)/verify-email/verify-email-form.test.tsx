import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
}));

const verifyEmail = vi.fn();
const resendVerification = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  verifyEmail: (...a: unknown[]) => verifyEmail(...a),
  resendVerification: (...a: unknown[]) => resendVerification(...a),
}));

import { VerifyEmailForm } from "./verify-email-form";

beforeEach(() => {
  replace.mockClear();
  verifyEmail.mockReset();
  resendVerification.mockReset();
  resendVerification.mockResolvedValue({ message: "ok" });
});

describe("VerifyEmailForm", () => {
  it("빈 코드면 verifyEmail을 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<VerifyEmailForm />);
    await user.click(screen.getByRole("button", { name: "인증 확인" }));
    expect(verifyEmail).not.toHaveBeenCalled();
  });

  it("코드 입력 후 제출 시 verifyEmail 호출 + /portfolios 이동", async () => {
    verifyEmail.mockResolvedValue({ message: "verified" });
    const user = userEvent.setup();
    render(<VerifyEmailForm />);
    await user.type(screen.getByLabelText("인증 코드"), "code123");
    await user.click(screen.getByRole("button", { name: "인증 확인" }));

    expect(verifyEmail).toHaveBeenCalledWith({ token: "code123" });
    expect(replace).toHaveBeenCalledWith("/portfolios");
  });

  it("재발송 클릭 시 resendVerification을 호출한다", async () => {
    const user = userEvent.setup();
    render(<VerifyEmailForm />);
    await user.click(screen.getByRole("button", { name: /재발송/ }));
    expect(resendVerification).toHaveBeenCalledTimes(1);
  });

  it("재발송 직후 쿨다운 동안 버튼이 비활성화된다", async () => {
    const user = userEvent.setup();
    render(<VerifyEmailForm />);
    await user.click(screen.getByRole("button", { name: /재발송/ }));
    expect(screen.getByRole("button", { name: /재발송/ })).toBeDisabled();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApiError } from "@/lib/api/client";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
}));

const apiLogin = vi.fn();
vi.mock("@/lib/api/auth", () => ({ login: (...a: unknown[]) => apiLogin(...a) }));

const storeLogin = vi.fn(() => Promise.resolve());
let mockUser: { isVerified: boolean } | null = { isVerified: true };
vi.mock("@/stores/authStore", () => ({
  useAuthStore: Object.assign(
    (selector: (s: unknown) => unknown) => selector({ login: storeLogin }),
    { getState: () => ({ user: mockUser }) },
  ),
}));

import { LoginForm } from "./login-form";

const TOKENS = {
  accessToken: "a",
  refreshToken: null,
  tokenType: "Bearer",
  expiresIn: 900,
};

beforeEach(() => {
  replace.mockClear();
  apiLogin.mockReset();
  storeLogin.mockClear();
  mockUser = { isVerified: true };
  sessionStorage.clear();
});

describe("LoginForm", () => {
  it("잘못된 이메일이면 로그인 API를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("이메일"), "not-email");
    await user.type(screen.getByLabelText("비밀번호"), "secret12");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(apiLogin).not.toHaveBeenCalled();
  });

  it("정상 입력 시 login → authStore.login → /portfolios 이동", async () => {
    apiLogin.mockResolvedValue(TOKENS);
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "secret12");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(apiLogin).toHaveBeenCalledWith({
      email: "user@example.com",
      password: "secret12",
    });
    // 기본은 "로그인 유지" 체크 상태 → remember=true
    expect(storeLogin).toHaveBeenCalledWith(TOKENS, true);
    expect(replace).toHaveBeenCalledWith("/portfolios");
  });

  it("로그인 유지 해제 시 remember=false로 로그인한다", async () => {
    apiLogin.mockResolvedValue(TOKENS);
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "secret12");
    await user.click(screen.getByLabelText("로그인 유지"));
    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(storeLogin).toHaveBeenCalledWith(TOKENS, false);
  });

  it("미인증 계정 로그인 시 /verify-email로 보낸다", async () => {
    mockUser = { isVerified: false };
    apiLogin.mockResolvedValue(TOKENS);
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "secret12");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    expect(replace).toHaveBeenCalledWith("/verify-email");
  });

  it("세션 만료 플래그가 있으면 만료 안내를 표시한다", () => {
    sessionStorage.setItem("rb.sessionExpired", "1");
    render(<LoginForm />);
    expect(screen.getByRole("status")).toHaveTextContent("세션이 만료");
  });

  it("세션 만료 플래그가 없으면 만료 안내를 표시하지 않는다", () => {
    render(<LoginForm />);
    expect(screen.queryByText(/세션이 만료/)).not.toBeInTheDocument();
  });

  it("탈퇴 신청 계정이면 복구 링크를 보여준다", async () => {
    apiLogin.mockRejectedValue(
      new ApiError(403, "ACCOUNT_PENDING_DELETION", "raw"),
    );
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("이메일"), "gone@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "secret12");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    const link = await screen.findByRole("link", { name: /복구/ });
    expect(link).toHaveAttribute("href", "/recover?email=gone%40example.com");
  });

  it("자격 불일치 시 에러 메시지를 표시한다", async () => {
    apiLogin.mockRejectedValue(
      new ApiError(401, "AUTH_INVALID_CREDENTIALS", "raw"),
    );
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "secret12");
    await user.click(screen.getByRole("button", { name: "로그인" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent?.length ?? 0).toBeGreaterThan(0);
    expect(replace).not.toHaveBeenCalled();
  });
});

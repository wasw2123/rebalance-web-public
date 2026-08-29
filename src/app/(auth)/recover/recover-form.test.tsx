import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(""),
}));

const recoverRequest = vi.fn();
const recoverConfirm = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  recoverRequest: (...a: unknown[]) => recoverRequest(...a),
  recoverConfirm: (...a: unknown[]) => recoverConfirm(...a),
}));

const getProviderToken = vi.fn();
vi.mock("@/lib/auth/social", () => ({
  getProviderToken: (...a: unknown[]) => getProviderToken(...a),
}));

const storeLogin = vi.fn(() => Promise.resolve());
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ login: storeLogin }),
}));

import { RecoverForm } from "./recover-form";

const TOKENS = {
  accessToken: "a",
  refreshToken: null,
  tokenType: "Bearer",
  expiresIn: 900,
};

beforeEach(() => {
  replace.mockClear();
  recoverRequest.mockReset().mockResolvedValue({ message: "ok" });
  recoverConfirm.mockReset().mockResolvedValue(TOKENS);
  getProviderToken.mockReset().mockResolvedValue("ptok");
  storeLogin.mockClear();
});

describe("RecoverForm", () => {
  it("이메일로 복구 코드를 요청하면 코드 입력이 나타난다", async () => {
    const user = userEvent.setup();
    render(<RecoverForm />);
    await user.type(screen.getByLabelText("이메일"), "me@example.com");
    await user.click(screen.getByRole("button", { name: "복구 코드 받기" }));
    expect(recoverRequest).toHaveBeenCalledWith({ email: "me@example.com" });
    expect(await screen.findByLabelText("복구 코드")).toBeInTheDocument();
  });

  it("코드로 복구를 확정하면 로그인 후 포트폴리오로 이동한다", async () => {
    const user = userEvent.setup();
    render(<RecoverForm />);
    await user.type(screen.getByLabelText("이메일"), "me@example.com");
    await user.click(screen.getByRole("button", { name: "복구 코드 받기" }));
    await user.type(await screen.findByLabelText("복구 코드"), "123456");
    await user.click(screen.getByRole("button", { name: "계정 복구" }));
    expect(recoverConfirm).toHaveBeenCalledWith({
      email: "me@example.com",
      code: "123456",
    });
    await waitFor(() => expect(storeLogin).toHaveBeenCalledWith(TOKENS));
    expect(replace).toHaveBeenCalledWith("/portfolios");
  });

  it("소셜 재인증으로 복구한다", async () => {
    const user = userEvent.setup();
    render(<RecoverForm />);
    await user.type(screen.getByLabelText("이메일"), "me@example.com");
    await user.click(screen.getByRole("button", { name: /Google/ }));
    expect(getProviderToken).toHaveBeenCalledWith("google");
    await waitFor(() =>
      expect(recoverConfirm).toHaveBeenCalledWith({
        email: "me@example.com",
        providerToken: "ptok",
      }),
    );
  });

  it("이메일이 비었으면 복구 코드를 요청하지 않는다", async () => {
    const user = userEvent.setup();
    render(<RecoverForm />);
    await user.click(screen.getByRole("button", { name: "복구 코드 받기" }));
    expect(recoverRequest).not.toHaveBeenCalled();
  });
});

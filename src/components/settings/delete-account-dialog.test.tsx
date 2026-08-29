import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

const deleteAccount = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  deleteAccount: (...a: unknown[]) => deleteAccount(...a),
}));

const getProviderToken = vi.fn();
vi.mock("@/lib/auth/social", () => ({
  getProviderToken: (...a: unknown[]) => getProviderToken(...a),
}));

const clearTokens = vi.fn();
vi.mock("@/lib/auth/token", () => ({ clearTokens: () => clearTokens() }));

const setUser = vi.fn();
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) => selector({ setUser }),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    message: vi.fn(),
  }),
}));

import { DeleteAccountDialog } from "./delete-account-dialog";

beforeEach(() => {
  replace.mockClear();
  deleteAccount.mockReset().mockResolvedValue({ message: "ok" });
  getProviderToken.mockReset().mockResolvedValue("ptok");
  clearTokens.mockClear();
  setUser.mockClear();
});

describe("DeleteAccountDialog", () => {
  it("local 가입자는 비밀번호로 탈퇴를 신청한다", async () => {
    const user = userEvent.setup();
    render(<DeleteAccountDialog authProvider="local" />);
    await user.click(screen.getByRole("button", { name: "회원 탈퇴" }));
    await user.type(await screen.findByLabelText("비밀번호 확인"), "pw1234");
    await user.click(screen.getByRole("button", { name: "탈퇴 신청" }));
    expect(deleteAccount).toHaveBeenCalledWith({ password: "pw1234" });
    expect(replace).toHaveBeenCalledWith("/login");
  });

  it("소셜 가입자는 provider 재인증 토큰으로 탈퇴를 신청한다", async () => {
    const user = userEvent.setup();
    render(<DeleteAccountDialog authProvider="google" />);
    await user.click(screen.getByRole("button", { name: "회원 탈퇴" }));
    await user.click(await screen.findByRole("button", { name: "탈퇴 신청" }));
    expect(getProviderToken).toHaveBeenCalledWith("google");
    expect(deleteAccount).toHaveBeenCalledWith({ providerToken: "ptok" });
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

const logoutAll = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  logoutAll: (...a: unknown[]) => logoutAll(...a),
}));

const clearTokens = vi.fn();
vi.mock("@/lib/auth/token", () => ({ clearTokens: () => clearTokens() }));

const setUser = vi.fn();
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) => selector({ setUser }),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

// 탈퇴 다이얼로그는 별도 단위 테스트가 있으므로 여기선 자식으로 스텁한다.
vi.mock("./delete-account-dialog", () => ({
  DeleteAccountDialog: () => <button>회원 탈퇴</button>,
}));

import { AccountSection } from "./account-section";

beforeEach(() => {
  replace.mockClear();
  logoutAll.mockReset().mockResolvedValue({ message: "ok" });
  clearTokens.mockClear();
  setUser.mockClear();
});

describe("AccountSection", () => {
  it("회원 탈퇴 진입점을 렌더한다", () => {
    render(<AccountSection authProvider="local" />);
    expect(screen.getByRole("button", { name: "회원 탈퇴" })).toBeInTheDocument();
  });

  it("전체 로그아웃을 확인하면 logoutAll 후 로컬 세션을 비우고 로그인으로 보낸다", async () => {
    const user = userEvent.setup();
    render(<AccountSection authProvider="local" />);
    await user.click(screen.getByRole("button", { name: "전체 로그아웃" }));
    await user.click(await screen.findByRole("button", { name: "로그아웃" }));
    await waitFor(() => expect(logoutAll).toHaveBeenCalledTimes(1));
    expect(clearTokens).toHaveBeenCalledTimes(1);
    expect(setUser).toHaveBeenCalledWith(null);
    expect(replace).toHaveBeenCalledWith("/login");
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const updateMutate = vi.fn();
vi.mock("@/hooks/user", () => ({
  useUpdateUser: () => ({ mutate: updateMutate, isPending: false }),
}));

const changePassword = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  changePassword: (...a: unknown[]) => changePassword(...a),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    message: vi.fn(),
  }),
}));

import { ProfileSection } from "./profile-section";
import type { UserResponse } from "@/types/api";

const LOCAL_USER: UserResponse = {
  id: "1",
  email: "me@example.com",
  displayName: "홍길동",
  authProvider: "local",
  isVerified: true,
  createdAt: "2026-01-01T00:00:00Z",
};
const GOOGLE_USER: UserResponse = { ...LOCAL_USER, authProvider: "google" };

beforeEach(() => {
  updateMutate.mockClear();
  changePassword.mockReset().mockResolvedValue({ message: "ok" });
});

describe("ProfileSection", () => {
  it("이메일과 가입 방식을 표시한다", () => {
    render(<ProfileSection user={LOCAL_USER} />);
    expect(screen.getByText("me@example.com")).toBeInTheDocument();
    expect(screen.getByText("이메일")).toBeInTheDocument();
  });

  it("local 가입자는 비밀번호 변경 폼을 노출한다", () => {
    render(<ProfileSection user={LOCAL_USER} />);
    expect(screen.getByLabelText("현재 비밀번호")).toBeInTheDocument();
  });

  it("소셜 가입자는 비밀번호 변경 폼을 숨기고 가입 방식을 표시한다", () => {
    render(<ProfileSection user={GOOGLE_USER} />);
    expect(screen.queryByLabelText("현재 비밀번호")).not.toBeInTheDocument();
    expect(screen.getByText("Google")).toBeInTheDocument();
  });

  it("표시 이름을 바꿔 저장하면 updateUser를 호출한다", async () => {
    const user = userEvent.setup();
    render(<ProfileSection user={LOCAL_USER} />);
    const input = screen.getByLabelText("표시 이름");
    await user.clear(input);
    await user.type(input, "새이름");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(updateMutate).toHaveBeenCalledWith(
      { displayName: "새이름" },
      expect.anything(),
    );
  });

  it("비밀번호를 정상 입력해 변경하면 changePassword를 호출한다", async () => {
    const user = userEvent.setup();
    render(<ProfileSection user={LOCAL_USER} />);
    await user.type(screen.getByLabelText("현재 비밀번호"), "oldpass1");
    await user.type(screen.getByLabelText("새 비밀번호"), "Newpass1!");
    await user.type(screen.getByLabelText("새 비밀번호 확인"), "Newpass1!");
    await user.click(screen.getByRole("button", { name: "비밀번호 변경" }));
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: "oldpass1",
      newPassword: "Newpass1!",
    });
  });
});

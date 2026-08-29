import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { PasswordInput } from "./password-input";

describe("PasswordInput", () => {
  it("기본은 가려진(password) 타입이고 토글로 표시된다", async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="비밀번호" />);
    const input = screen.getByLabelText("비밀번호");
    expect(input).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "비밀번호 표시" }));
    expect(input).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "비밀번호 숨기기" }));
    expect(input).toHaveAttribute("type", "password");
  });

  it("Caps Lock이 켜져 있으면 경고를 보여준다", () => {
    render(<PasswordInput aria-label="비밀번호" />);
    const input = screen.getByLabelText("비밀번호");
    fireEvent.keyDown(input, { key: "a", modifierCapsLock: true });
    expect(screen.getByText(/Caps Lock/)).toBeInTheDocument();
  });

  it("Caps Lock이 꺼져 있으면 경고가 없다", () => {
    render(<PasswordInput aria-label="비밀번호" />);
    const input = screen.getByLabelText("비밀번호");
    fireEvent.keyDown(input, { key: "a", modifierCapsLock: false });
    expect(screen.queryByText(/Caps Lock/)).not.toBeInTheDocument();
  });
});

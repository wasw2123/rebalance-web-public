import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MoneyInput } from "./money-input";

describe("MoneyInput", () => {
  it("초기값을 천단위 구분해 표시한다", () => {
    render(<MoneyInput value={1000000} currency="KRW" onCommit={() => {}} />);
    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe(
      "1,000,000",
    );
  });

  it("통화 기호(₩)를 함께 보여준다", () => {
    render(<MoneyInput value={0} currency="KRW" onCommit={() => {}} />);
    expect(screen.getByText("₩")).toBeInTheDocument();
  });

  it("입력하면 천단위 콤마가 자동으로 붙는다", async () => {
    const user = userEvent.setup();
    render(<MoneyInput value={0} currency="KRW" onCommit={() => {}} />);
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "2000000");
    expect((input as HTMLInputElement).value).toBe("2,000,000");
  });

  it("포커스를 벗어나면 숫자 값으로 onCommit을 호출한다", async () => {
    const onCommit = vi.fn();
    const user = userEvent.setup();
    render(<MoneyInput value={0} currency="KRW" onCommit={onCommit} />);
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "1500000");
    await user.tab();
    expect(onCommit).toHaveBeenCalledWith(1500000);
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { WeightPicker } from "./weight-picker";

describe("WeightPicker (스텝퍼)", () => {
  it("좌우 화살표 버튼을 렌더한다", () => {
    render(<WeightPicker value={1} onChange={() => {}} ariaLabel="상대 비중" />);
    expect(screen.getByRole("button", { name: "상대 비중 감소" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "상대 비중 증가" })).toBeInTheDocument();
  });

  it("증가 화살표를 누르면 다음 단계 값으로 onChange를 호출한다", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<WeightPicker value={1} onChange={onChange} ariaLabel="상대 비중" />);
    await user.click(screen.getByRole("button", { name: "상대 비중 증가" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("감소 화살표는 1에서 0.5로 내려간다", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<WeightPicker value={1} onChange={onChange} ariaLabel="상대 비중" />);
    await user.click(screen.getByRole("button", { name: "상대 비중 감소" }));
    expect(onChange).toHaveBeenCalledWith(0.5);
  });

  it("최솟값(0)에서는 감소 화살표가 비활성이다", () => {
    render(<WeightPicker value={0} onChange={() => {}} ariaLabel="상대 비중" />);
    expect(screen.getByRole("button", { name: "상대 비중 감소" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "상대 비중 증가" })).toBeEnabled();
  });

  it("최댓값(20)에서는 증가 화살표가 비활성이다", () => {
    render(<WeightPicker value={20} onChange={() => {}} ariaLabel="상대 비중" />);
    expect(screen.getByRole("button", { name: "상대 비중 증가" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "상대 비중 감소" })).toBeEnabled();
  });

  it("직접 입력 후 포커스를 벗어나면 그 숫자로 onChange를 호출한다", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<WeightPicker value={1} onChange={onChange} ariaLabel="상대 비중" />);
    const input = screen.getByLabelText("상대 비중");
    await user.clear(input);
    await user.type(input, "15");
    await user.tab();
    expect(onChange).toHaveBeenCalledWith(15);
  });

  it("현재 값을 입력 필드에 표시한다", () => {
    render(<WeightPicker value={5} onChange={() => {}} ariaLabel="상대 비중" />);
    expect((screen.getByLabelText("상대 비중") as HTMLInputElement).value).toBe("5");
  });
});

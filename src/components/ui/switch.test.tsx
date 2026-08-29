import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Switch } from "./switch";

describe("Switch", () => {
  it("checked 상태를 반영하고 switch 역할을 가진다", () => {
    render(<Switch aria-label="t" checked readOnly />);
    const el = screen.getByRole("switch") as HTMLInputElement;
    expect(el.checked).toBe(true);
  });

  it("클릭하면 onChange가 호출된다", async () => {
    const onChange = vi.fn();
    render(<Switch aria-label="t" checked={false} onChange={onChange} />);
    await userEvent.click(screen.getByRole("switch"));
    expect(onChange).toHaveBeenCalled();
  });
});

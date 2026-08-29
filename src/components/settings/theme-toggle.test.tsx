import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const setTheme = vi.fn();
// next-themes는 브라우저 전역(localStorage·matchMedia)에 의존하므로 useTheme를 모킹한다.
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "system", setTheme }),
}));

import { ThemeToggle } from "./theme-toggle";

beforeEach(() => {
  setTheme.mockClear();
});

describe("ThemeToggle", () => {
  it("현재 테마를 선택값으로 보여준다", () => {
    render(<ThemeToggle />);
    const select = screen.getByLabelText("테마") as HTMLSelectElement;
    expect(select.value).toBe("system");
  });

  it("선택 변경 시 setTheme와 onChange를 호출한다", async () => {
    const onChange = vi.fn();
    render(<ThemeToggle onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText("테마"), "dark");
    expect(setTheme).toHaveBeenCalledWith("dark");
    expect(onChange).toHaveBeenCalledWith("dark");
  });
});

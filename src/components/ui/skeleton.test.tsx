import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("data-slot=skeleton과 기본 펄스/배경 클래스를 가진다", () => {
    render(<Skeleton data-testid="sk" />);
    const el = screen.getByTestId("sk");
    expect(el).toHaveAttribute("data-slot", "skeleton");
    expect(el.className).toContain("animate-pulse");
    expect(el.className).toContain("bg-muted");
  });

  it("전달한 className을 병합한다", () => {
    render(<Skeleton data-testid="sk" className="h-8 w-32" />);
    const el = screen.getByTestId("sk");
    expect(el.className).toContain("h-8");
    expect(el.className).toContain("w-32");
  });
});

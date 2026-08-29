import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DeviationBadge } from "./deviation-badge";

describe("DeviationBadge", () => {
  it("정상이면 '정상' + success 색", () => {
    render(<DeviationBadge exceeded={false} />);
    const badge = screen.getByText("정상");
    expect(badge.className).toMatch(/success/);
  });

  it("초과면 '초과' + warning 색", () => {
    render(<DeviationBadge exceeded />);
    const badge = screen.getByText("초과");
    expect(badge.className).toMatch(/warning/);
  });
});

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WeightBar } from "./weight-bar";

describe("WeightBar", () => {
  it("실제 비중만큼 채우고 progressbar aria 값에 반영한다", () => {
    render(<WeightBar targetPct={30} actualPct={24} />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "24");
    expect(screen.getByTestId("weight-fill")).toHaveStyle({ width: "24%" });
  });

  it("목표 비중 위치에 마커를 둔다", () => {
    render(<WeightBar targetPct={30} actualPct={24} />);
    expect(screen.getByTestId("weight-marker")).toHaveStyle({ left: "30%" });
  });

  it("100을 넘는 값은 100%로 클램프한다", () => {
    render(<WeightBar targetPct={120} actualPct={130} />);
    expect(screen.getByTestId("weight-fill")).toHaveStyle({ width: "100%" });
    expect(screen.getByTestId("weight-marker")).toHaveStyle({ left: "100%" });
  });

  it("scaleMax를 주면 그 비율로 막대를 채운다 (작은 비중도 폭 활용)", () => {
    render(<WeightBar targetPct={16} actualPct={8} scaleMax={32} />);
    // 8/32 = 25%, 16/32 = 50%
    expect(screen.getByTestId("weight-fill")).toHaveStyle({ width: "25%" });
    expect(screen.getByTestId("weight-marker")).toHaveStyle({ left: "50%" });
  });

  it("괴리 초과면 warning, 정상이면 success 색을 쓴다", () => {
    const { rerender } = render(
      <WeightBar targetPct={30} actualPct={24} exceeded />,
    );
    expect(screen.getByTestId("weight-fill").className).toMatch(/warning/);
    rerender(<WeightBar targetPct={30} actualPct={24} />);
    expect(screen.getByTestId("weight-fill").className).toMatch(/success/);
  });
});

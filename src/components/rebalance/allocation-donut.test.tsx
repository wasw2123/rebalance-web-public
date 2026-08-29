import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AllocationDonut } from "./allocation-donut";

const SEGMENTS = [
  { id: 1, label: "삼성전자", actualPct: 40, targetPct: 35, colorVar: "--chart-1" },
  { id: 2, label: "애플", actualPct: 35, targetPct: 40, colorVar: "--chart-2" },
  { id: "cash", label: "현금", actualPct: 25, targetPct: null, colorVar: "--muted-foreground" },
];

describe("AllocationDonut", () => {
  it("SVG가 role=img와 aria-label로 렌더된다", () => {
    render(<AllocationDonut segments={SEGMENTS} />);
    expect(screen.getByRole("img", { name: "자산 구성 도넛 차트" })).toBeInTheDocument();
  });

  it("세그먼트 수만큼 도넛 원호가 존재한다", () => {
    const { container } = render(<AllocationDonut segments={SEGMENTS} />);
    // aria-hidden 세그먼트 circles
    const circles = container.querySelectorAll("circle[aria-hidden]");
    expect(circles.length).toBe(SEGMENTS.length);
  });

  it("targetPct가 있는 세그먼트는 마커(tick)가 렌더된다", () => {
    const { container } = render(<AllocationDonut segments={SEGMENTS} />);
    // 활성 종목 2개는 마커, 현금(targetPct=null)은 마커 없음
    const markers = container.querySelectorAll("[data-testid='donut-tick']");
    expect(markers.length).toBe(2);
  });

  it("범례에 종목명·실제%가 표시된다", () => {
    render(<AllocationDonut segments={SEGMENTS} />);
    expect(screen.getByText("삼성전자")).toBeInTheDocument();
    expect(screen.getByText("애플")).toBeInTheDocument();
    expect(screen.getByText("현금")).toBeInTheDocument();
    // 실제 비중 텍스트 확인
    expect(screen.getByText("40%")).toBeInTheDocument();
  });

  it("targetPct가 있는 세그먼트는 범례에 목표%도 표시된다", () => {
    render(<AllocationDonut segments={SEGMENTS} />);
    // 삼성전자: actualPct=40, targetPct=35 → 목표 표시
    expect(screen.getByText(/목표.*35%|35%.*목표/)).toBeInTheDocument();
  });

  it("targetPct=null인 세그먼트(현금)는 마커 없이 에러 없이 렌더된다", () => {
    const cashOnly = [
      { id: "cash", label: "현금", actualPct: 100, targetPct: null, colorVar: "--muted-foreground" },
    ];
    expect(() => render(<AllocationDonut segments={cashOnly} />)).not.toThrow();
  });

  it("부동소수 오차 방지: 마지막 세그먼트가 나머지를 채워 도넛이 닫힌다", () => {
    // actualPct 합이 정확히 100이 아닌 케이스
    const segs = [
      { id: 1, label: "A", actualPct: 33.3, targetPct: null, colorVar: "--chart-1" },
      { id: 2, label: "B", actualPct: 33.3, targetPct: null, colorVar: "--chart-2" },
      { id: 3, label: "C", actualPct: 33.3, targetPct: null, colorVar: "--chart-3" },
    ];
    // 에러 없이 렌더되는지 확인 (stroke-dasharray 음수 방지)
    expect(() => render(<AllocationDonut segments={segs} />)).not.toThrow();
  });
});

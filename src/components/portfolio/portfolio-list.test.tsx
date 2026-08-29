import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const usePortfolios = vi.fn();
vi.mock("@/hooks/portfolios", () => ({
  usePortfolios: () => usePortfolios(),
}));

// 모달 내부는 격리 — 목록은 트리거 존재만 확인
vi.mock("./create-portfolio-modal", () => ({
  CreatePortfolioModal: () => <button>포트폴리오 만들기</button>,
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { PortfolioList } from "./portfolio-list";

beforeEach(() => usePortfolios.mockReset());

describe("PortfolioList", () => {
  it("로딩 중에는 스켈레톤 플레이스홀더를 보여준다", () => {
    usePortfolios.mockReturnValue({ isLoading: true });
    const { container } = render(<PortfolioList />);
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);
  });

  it("포트폴리오가 없으면 생성 유도와 만들기 버튼을 보여준다", () => {
    usePortfolios.mockReturnValue({ isLoading: false, data: [] });
    render(<PortfolioList />);
    expect(screen.getByText(/아직 포트폴리오가 없습니다/)).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", { name: "포트폴리오 만들기" }).length,
    ).toBeGreaterThan(0);
  });

  it("포트폴리오 목록을 카드로 렌더하고 상세로 링크한다", () => {
    usePortfolios.mockReturnValue({
      isLoading: false,
      data: [
        {
          id: "p-krw",
          name: "내 한국주식",
          currency: "KRW",
          stockRatio: 70,
          cashBalance: 1000000,
          deviationThreshold: 5,
          holdingsCount: 3,
          totalValue: 5000000,
          createdAt: "",
          updatedAt: "",
        },
        {
          id: "p-usd",
          name: "US Growth",
          currency: "USD",
          stockRatio: 90,
          cashBalance: 1000,
          deviationThreshold: 5,
          holdingsCount: 2,
          totalValue: 12000,
          createdAt: "",
          updatedAt: "",
        },
      ],
    });
    render(<PortfolioList />);
    expect(screen.getByText("내 한국주식")).toBeInTheDocument();
    expect(screen.getByText("US Growth")).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    const hrefs = links.map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/portfolios/p-krw");
    expect(hrefs).toContain("/portfolios/p-usd");
  });
});

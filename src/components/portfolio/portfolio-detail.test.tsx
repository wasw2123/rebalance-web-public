import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";


vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

const { updatePortfolioMock, updateHoldingMock } = vi.hoisted(() => ({
  updatePortfolioMock: vi.fn(() => Promise.resolve()),
  updateHoldingMock: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/lib/api/portfolios", () => ({
  updatePortfolio: updatePortfolioMock,
  updateHolding: updateHoldingMock,
}));

const usePortfolio = vi.fn();
const usePortfolioStatus = vi.fn();
const noopMutation = { mutate: vi.fn(), mutateAsync: vi.fn(() => Promise.resolve()), isPending: false };

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
  }),
}));

vi.mock("@/hooks/notes", () => ({
  useAssetNotes: () => ({ data: undefined }),
  useUserNotes: () => ({ data: undefined, isLoading: false }),
  useCreateHoldingNote: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateHoldingNote: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteHoldingNote: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/hooks/portfolios", () => ({
  usePortfolio: () => usePortfolio(),
  usePortfolioStatus: () => usePortfolioStatus(),
  useDeletePortfolio: () => noopMutation,
  useRefreshPrices: () => noopMutation,
  useReorderHoldings: () => noopMutation,
  useApplyRebalanceGuide: () => noopMutation,
  useUpdatePortfolio: () => noopMutation,
  useUpdateHolding: () => noopMutation,
  useToggleLongTerm: () => noopMutation,
  useDeleteHolding: () => noopMutation,
  useSimulate: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useSnapshots: () => ({ data: [], isLoading: false }),
  useMemos: () => ({ data: [], isLoading: false }),
  useCreateMemo: () => noopMutation,
  useUpdateMemo: () => noopMutation,
  useDeleteMemo: () => noopMutation,
}));

import { PortfolioDetail } from "./portfolio-detail";

const PORTFOLIO = {
  id: "p1",
  name: "내 한국주식",
  currency: "KRW",
  stockRatio: 70,
  cashBalance: 1000000,
  deviationThreshold: 5,
  totalStockValue: 4000000,
  totalValue: 5000000,
  createdAt: "",
  updatedAt: "",
  holdings: [
    {
      id: 1,
      assetId: 10,
      ticker: "005930",
      nameKo: "삼성전자",
      currency: "KRW",
      quantity: 10,
      weight: 5,
      isLongTerm: false,
      currentPrice: 70000,
      currentValue: 700000,
      priceFetchedAt: "",
    },
  ],
};

beforeEach(() => {
  usePortfolio.mockReset();
  usePortfolioStatus.mockReturnValue({ isLoading: true });
  updatePortfolioMock.mockClear();
  updateHoldingMock.mockClear();
});

describe("PortfolioDetail", () => {
  it("로딩 중에는 스켈레톤 플레이스홀더를 보여준다", () => {
    usePortfolio.mockReturnValue({ isLoading: true });
    const { container } = render(<PortfolioDetail id="p1" />);
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);
  });

  it("총 평가액과 보유 종목, 포트폴리오 이름을 렌더한다", () => {
    usePortfolio.mockReturnValue({ isLoading: false, data: PORTFOLIO });
    render(<PortfolioDetail id="p1" />);
    expect(screen.getByText("삼성전자")).toBeInTheDocument();
    expect(screen.getByText(/005930/)).toBeInTheDocument();
    // 포트폴리오 이름이 제목으로 노출
    expect(
      screen.getByRole("heading", { name: "내 한국주식" }),
    ).toBeInTheDocument();
  });

  it("요약에 주식 평가액과 현금 잔액을 포맷해 표시한다", () => {
    usePortfolio.mockReturnValue({ isLoading: false, data: PORTFOLIO });
    render(<PortfolioDetail id="p1" />);
    // 주식 평가액(totalStockValue)·현금 잔액(cashBalance)이 통화 포맷으로 노출
    expect(screen.getByText(/₩4,000,000/)).toBeInTheDocument();
    expect(screen.getByText(/₩1,000,000/)).toBeInTheDocument();
  });

  it("가격이 없는 종목이 있으면 '가격 새로고침' 버튼을 보여준다", () => {
    usePortfolio.mockReturnValue({
      isLoading: false,
      data: {
        ...PORTFOLIO,
        holdings: [
          { ...PORTFOLIO.holdings[0], currentPrice: null, currentValue: null },
        ],
      },
    });
    render(<PortfolioDetail id="p1" />);
    expect(
      screen.getByRole("button", { name: "가격 새로고침" }),
    ).toBeInTheDocument();
  });

  it("status가 있으면 괴리율 뱃지와 시뮬레이션 버튼을 보여준다", () => {
    usePortfolio.mockReturnValue({ isLoading: false, data: PORTFOLIO });
    usePortfolioStatus.mockReturnValue({
      isLoading: false,
      data: {
        portfolioId: "p1",
        portfolioName: "내 한국주식",
        currency: "KRW",
        totalValue: 5000000,
        totalStockValue: 4000000,
        totalLongTermValue: 0,
        cashBalance: 1000000,
        targetStockRatio: 70,
        actualStockRatio: 80,
        stockDeviationPct: 10,
        targetCashRatio: 30,
        actualCashRatio: 20,
        cashDeviationPct: -10,
        isRebalanceNeeded: true,
        maxDeviationPct: 10,
        deviationThreshold: 5,
        holdings: [],
        priceFetchedAt: null,
        calculatedAt: "",
      },
    });
    render(<PortfolioDetail id="p1" />);
    expect(screen.getByText("초과")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /시뮬레이션/ })).toBeInTheDocument();
    // 헤더 요약에 실제 비중(주식 80% / 현금 20%)이 함께 노출된다
    // (도넛 범례에도 같은 값이 노출될 수 있으므로 getAllByText로 확인)
    expect(screen.getAllByText("80%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("20%").length).toBeGreaterThanOrEqual(1);
  });

  it("장기보유 종목을 별도 섹션(하단)으로 분리해 보여준다", () => {
    usePortfolio.mockReturnValue({
      isLoading: false,
      data: {
        ...PORTFOLIO,
        holdings: [
          { ...PORTFOLIO.holdings[0], id: 1, displayOrder: 0 },
          {
            ...PORTFOLIO.holdings[0],
            id: 2,
            displayOrder: 1,
            ticker: "AAPL",
            nameKo: "애플",
            isLongTerm: true,
          },
        ],
      },
    });
    render(<PortfolioDetail id="p1" />);
    expect(screen.getByText(/리밸런싱 제외 종목/)).toBeInTheDocument();
    expect(screen.getByText("애플")).toBeInTheDocument();
  });

  it("보유 종목이 없으면 빈 안내", () => {
    usePortfolio.mockReturnValue({
      isLoading: false,
      data: { ...PORTFOLIO, holdings: [] },
    });
    render(<PortfolioDetail id="p1" />);
    expect(screen.getByText(/종목이 없습니다/)).toBeInTheDocument();
  });

  it("localStorage에 저장된 weightMode가 ABSOLUTE인 경우 목표 비중 인풋이 렌더된다", () => {
    localStorage.setItem("portfolio-allocation-mode-p1", "absolute");
    usePortfolio.mockReturnValue({ isLoading: false, data: PORTFOLIO });
    usePortfolioStatus.mockReturnValue({
      isLoading: false,
      data: {
        portfolioId: "p1",
        portfolioName: "내 한국주식",
        currency: "KRW",
        totalValue: 5000000,
        totalStockValue: 4000000,
        totalLongTermValue: 0,
        cashBalance: 1000000,
        targetStockRatio: 70,
        actualStockRatio: 80,
        stockDeviationPct: 10,
        targetCashRatio: 30,
        actualCashRatio: 20,
        cashDeviationPct: -10,
        isRebalanceNeeded: true,
        maxDeviationPct: 10,
        deviationThreshold: 5,
        holdings: [
          {
            holdingId: 1,
            ticker: "005930",
            nameKo: "삼성전자",
            isLongTerm: false,
            actualPct: 80,
            targetPct: 70,
            deviationPct: 10,
            weight: 5,
          }
        ],
        priceFetchedAt: null,
        calculatedAt: "",
      },
    });

    render(<PortfolioDetail id="p1" />);
    expect(screen.getByLabelText("목표 비중 (%)")).toBeInTheDocument();
  });

  it("목표 비중 변경 시 합이 100%를 초과하면 오류 메시지가 노출되고 API 호출을 하지 않는다", async () => {
    localStorage.setItem("portfolio-allocation-mode-p1", "absolute");
    usePortfolio.mockReturnValue({ isLoading: false, data: PORTFOLIO });
    usePortfolioStatus.mockReturnValue({
      isLoading: false,
      data: {
        portfolioId: "p1",
        portfolioName: "내 한국주식",
        currency: "KRW",
        totalValue: 5000000,
        totalStockValue: 4000000,
        totalLongTermValue: 0,
        cashBalance: 1000000,
        targetStockRatio: 70,
        actualStockRatio: 80,
        stockDeviationPct: 10,
        targetCashRatio: 30,
        actualCashRatio: 20,
        cashDeviationPct: -10,
        isRebalanceNeeded: true,
        maxDeviationPct: 10,
        deviationThreshold: 5,
        holdings: [
          {
            holdingId: 1,
            ticker: "005930",
            nameKo: "삼성전자",
            isLongTerm: false,
            actualPct: 80,
            targetPct: 70,
            deviationPct: 10,
            weight: 5,
          }
        ],
        priceFetchedAt: null,
        calculatedAt: "",
      },
    });

    render(<PortfolioDetail id="p1" />);
    const input = screen.getByLabelText("목표 비중 (%)");
    fireEvent.change(input, { target: { value: "120" } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.getByText("주식 비중의 합이 100%를 초과할 수 없습니다.")).toBeInTheDocument();
    });
    expect(updatePortfolioMock).not.toHaveBeenCalled();
    expect(updateHoldingMock).not.toHaveBeenCalled();
  });

  it("목표 비중 변경 시 합이 100% 이하이면 포트폴리오 stockRatio와 종목 weight를 업데이트한다", async () => {
    localStorage.setItem("portfolio-allocation-mode-p1", "absolute");
    usePortfolio.mockReturnValue({ isLoading: false, data: PORTFOLIO });
    usePortfolioStatus.mockReturnValue({
      isLoading: false,
      data: {
        portfolioId: "p1",
        portfolioName: "내 한국주식",
        currency: "KRW",
        totalValue: 5000000,
        totalStockValue: 4000000,
        totalLongTermValue: 0,
        cashBalance: 1000000,
        targetStockRatio: 70,
        actualStockRatio: 80,
        stockDeviationPct: 10,
        targetCashRatio: 30,
        actualCashRatio: 20,
        cashDeviationPct: -10,
        isRebalanceNeeded: true,
        maxDeviationPct: 10,
        deviationThreshold: 5,
        holdings: [
          {
            holdingId: 1,
            ticker: "005930",
            nameKo: "삼성전자",
            isLongTerm: false,
            actualPct: 80,
            targetPct: 70,
            deviationPct: 10,
            weight: 5,
          }
        ],
        priceFetchedAt: null,
        calculatedAt: "",
      },
    });

    render(<PortfolioDetail id="p1" />);
    const input = screen.getByLabelText("목표 비중 (%)");
    fireEvent.change(input, { target: { value: "60" } });
    fireEvent.blur(input);

    await waitFor(() => {
      expect(screen.queryByText("주식 비중의 합이 100%를 초과할 수 없습니다.")).not.toBeInTheDocument();
      expect(noopMutation.mutateAsync).not.toHaveBeenCalled();
      expect(updateHoldingMock).toHaveBeenCalledWith("p1", 1, { absTargetPct: 60 });
    });
  });
});

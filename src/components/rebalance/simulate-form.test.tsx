import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mutateAsync = vi.fn<(body: unknown) => Promise<unknown>>();
vi.mock("@/hooks/portfolios", () => ({
  useSimulate: () => ({ mutateAsync, isPending: false }),
  useApplyRebalanceGuide: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { SimulateForm } from "./simulate-form";

const SIMRESULT = {
  portfolioId: "p1",
  currency: "KRW",
  additionalCash: 1000000,
  currentTotalValue: 5000000,
  projectedTotalValue: 6000000,
  // 백엔드 Decimal 직렬화 → 비율은 문자열로 올 수 있다(Money)
  projectedStockRatio: "80.00",
  projectedCashRatio: "20.00",
  holdings: [
    {
      holdingId: 1,
      assetId: 10,
      ticker: "005930",
      nameKo: "삼성전자",
      action: "BUY",
      actionShares: 5,
      actionValue: 350000,
    },
  ],
  totalBuyCost: 900000,
  totalSellProceeds: 0,
  remainingCash: 100000,
};

beforeEach(() => mutateAsync.mockReset());

describe("SimulateForm", () => {
  it("금액이 비어 있으면 제출 버튼이 비활성이다", () => {
    render(<SimulateForm portfolioId="p1" currency="KRW" />);
    expect(screen.getByRole("button", { name: "시뮬레이션" })).toBeDisabled();
  });

  it("0을 입력하면 제출 버튼이 비활성이다", async () => {
    const user = userEvent.setup();
    render(<SimulateForm portfolioId="p1" currency="KRW" />);
    await user.type(screen.getByLabelText("추가 불입 금액"), "0");
    expect(screen.getByRole("button", { name: "시뮬레이션" })).toBeDisabled();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("양수 금액을 제출하면 simulate를 호출하고 결과를 보여준다", async () => {
    mutateAsync.mockResolvedValue(SIMRESULT);
    const user = userEvent.setup();
    render(<SimulateForm portfolioId="p1" currency="KRW" />);

    await user.type(screen.getByLabelText("추가 불입 금액"), "1000000");
    await user.click(screen.getByRole("button", { name: "시뮬레이션" }));

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    const body = mutateAsync.mock.calls[0][0] as Record<string, unknown>;
    expect(body.additionalCash).toBe(1000000);
    expect(body.fullRebalance).toBe(true);

    // 결과 미리보기(종목 액션·잔여 현금)가 렌더된다
    expect(await screen.findByText("삼성전자")).toBeInTheDocument();
    expect(screen.getByText(/매수 5주/)).toBeInTheDocument();
  });
});

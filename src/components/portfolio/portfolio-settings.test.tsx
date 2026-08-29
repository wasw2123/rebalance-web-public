import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mutate = vi.fn();
vi.mock("@/hooks/portfolios", () => ({
  useUpdatePortfolio: () => ({ mutate }),
}));

import { PortfolioSettings } from "./portfolio-settings";

const PORTFOLIO = {
  id: "p1",
  name: "내 한국주식",
  currency: "KRW" as const,
  stockRatio: 70,
  cashBalance: 1000000,
  deviationThreshold: 5,
  deviationAlertEnabled: true,
  totalStockValue: 0,
  totalValue: 0,
  createdAt: "",
  updatedAt: "",
  holdings: [],
};

beforeEach(() => mutate.mockClear());

describe("PortfolioSettings (인라인 자동 저장)", () => {
  it("괴리 임계치를 바꾸면 저장한다", async () => {
    const user = userEvent.setup();
    render(<PortfolioSettings portfolio={PORTFOLIO} weightMode="relative" />);
    const t = screen.getByLabelText("임계치");
    await user.clear(t);
    await user.type(t, "8");
    await user.tab();
    expect(mutate).toHaveBeenCalledWith({ deviationThreshold: 8 });
  });

  it("현금 잔액을 바꾸면 숫자(콤마 제거)로 저장한다", async () => {
    const user = userEvent.setup();
    render(<PortfolioSettings portfolio={PORTFOLIO} weightMode="relative" />);
    const cash = screen.getByLabelText("현금 잔액");
    await user.clear(cash);
    await user.type(cash, "2000000");
    await user.tab();
    expect(mutate).toHaveBeenCalledWith({ cashBalance: 2000000 });
  });

  it("props의 portfolio가 업데이트되면 입력 필드의 값도 갱신된다", () => {
    const { rerender } = render(<PortfolioSettings portfolio={PORTFOLIO} weightMode="relative" />);
    const thresholdInput = screen.getByLabelText(
      "임계치",
    ) as HTMLInputElement;
    expect(thresholdInput.value).toBe("5");

    const updatedPortfolio = { ...PORTFOLIO, deviationThreshold: 8 };
    rerender(<PortfolioSettings portfolio={updatedPortfolio} weightMode="relative" />);

    const updatedThreshold = screen.getByLabelText(
      "임계치",
    ) as HTMLInputElement;
    expect(updatedThreshold.value).toBe("8");
  });
});

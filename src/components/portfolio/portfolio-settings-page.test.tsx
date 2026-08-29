import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const updateMutate = vi.fn();
const deleteMutateAsync = vi.fn(() => Promise.resolve());
const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/hooks/portfolios", () => ({
  useUpdatePortfolio: () => ({ mutate: updateMutate }),
  useDeletePortfolio: () => ({ mutateAsync: deleteMutateAsync }),
}));

import { PortfolioSettingsPage } from "./portfolio-settings-page";
import type { PortfolioDetailResponse } from "@/types/api";

const PORTFOLIO: PortfolioDetailResponse = {
  id: "p1",
  name: "내 한국주식",
  currency: "KRW",
  stockRatio: 70,
  cashBalance: 1000000,
  deviationThreshold: 5,
  deviationAlertEnabled: true,
  totalStockValue: 4000000,
  totalValue: 5000000,
  createdAt: "",
  updatedAt: "",
  holdings: [],
};

beforeEach(() => {
  updateMutate.mockClear();
  deleteMutateAsync.mockClear();
  pushMock.mockClear();
});

describe("PortfolioSettingsPage", () => {
  it("포트폴리오 이름을 편집할 수 있다", async () => {
    const user = userEvent.setup();
    render(
      <PortfolioSettingsPage
        portfolio={PORTFOLIO}
        weightMode="relative"
        onModeChange={vi.fn()}
      />,
    );

    const nameInput = screen.getByLabelText("포트폴리오 이름");
    expect(nameInput).toHaveValue("내 한국주식");

    await user.clear(nameInput);
    await user.type(nameInput, "새 이름");
    await user.tab();

    expect(updateMutate).toHaveBeenCalledWith({ name: "새 이름" });
  });

  it("비중 모드 세그먼트가 현재 모드를 반영한다", () => {
    const onModeChange = vi.fn();
    render(
      <PortfolioSettingsPage
        portfolio={PORTFOLIO}
        weightMode="relative"
        onModeChange={onModeChange}
      />,
    );

    expect(screen.getByText("상대 비중").closest("button")).toHaveClass("bg-primary");
  });

  it("비중 모드를 변경하면 onModeChange가 호출된다", async () => {
    const user = userEvent.setup();
    const onModeChange = vi.fn();
    render(
      <PortfolioSettingsPage
        portfolio={PORTFOLIO}
        weightMode="relative"
        onModeChange={onModeChange}
      />,
    );

    await user.click(screen.getByText("절대 비중"));
    expect(onModeChange).toHaveBeenCalledWith("absolute");
  });

  it("괴리 알림 토글이 렌더된다", () => {
    render(
      <PortfolioSettingsPage
        portfolio={PORTFOLIO}
        weightMode="relative"
        onModeChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("괴리 알림")).toBeInTheDocument();
  });

  it("괴리 알림 토글 시 저장된다", async () => {
    const user = userEvent.setup();
    render(
      <PortfolioSettingsPage
        portfolio={{ ...PORTFOLIO, deviationAlertEnabled: true }}
        weightMode="relative"
        onModeChange={vi.fn()}
      />,
    );

    await user.click(screen.getByLabelText("괴리 알림"));
    expect(updateMutate).toHaveBeenCalledWith({ deviationAlertEnabled: false });
  });

  it("포트폴리오 삭제 버튼이 렌더된다", () => {
    render(
      <PortfolioSettingsPage
        portfolio={PORTFOLIO}
        weightMode="relative"
        onModeChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "포트폴리오 삭제" })).toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mutateAsync = vi.fn<(body: unknown) => Promise<unknown>>(() =>
  Promise.resolve({}),
);
vi.mock("@/hooks/portfolios", () => ({
  useCreatePortfolio: () => ({ mutateAsync, isPending: false }),
}));

import { CreatePortfolioForm } from "./create-portfolio-form";

beforeEach(() => mutateAsync.mockClear());

describe("CreatePortfolioForm", () => {
  it("이름이 비면 생성하지 않는다", async () => {
    const user = userEvent.setup();
    render(<CreatePortfolioForm existingCurrencies={[]} />);
    await user.click(screen.getByRole("button", { name: "만들기" }));
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("이름·통화만 입력하면 기본값과 함께 생성하고 onCreated를 호출한다", async () => {
    const onCreated = vi.fn();
    const user = userEvent.setup();
    render(<CreatePortfolioForm existingCurrencies={[]} onCreated={onCreated} />);

    await user.type(screen.getByLabelText("이름"), "내 한국주식");
    await user.click(screen.getByRole("button", { name: "만들기" }));

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    const body = mutateAsync.mock.calls[0][0] as Record<string, unknown>;
    expect(body.name).toBe("내 한국주식");
    expect(body.currency).toBe("KRW");
    // 비중·현금·임계치는 기본값으로 채워진다
    expect(body.stockRatio).toBe(70);
    expect(body.cashBalance).toBe(0);
    expect(body.deviationThreshold).toBe(5);
    expect(onCreated).toHaveBeenCalled();
  });

  it("KRW·USD가 모두 있으면 안내만 보여주고 폼을 숨긴다", () => {
    render(<CreatePortfolioForm existingCurrencies={["KRW", "USD"]} />);
    expect(screen.getByText(/하나씩만 만들 수 있어요/)).toBeInTheDocument();
    expect(screen.queryByLabelText("이름")).not.toBeInTheDocument();
  });
});

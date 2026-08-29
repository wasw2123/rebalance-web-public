import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// 디바운스는 즉시 통과시켜 타이머 불필요
vi.mock("@/hooks/useDebouncedValue", () => ({
  useDebouncedValue: (v: unknown) => v,
}));

const useAssetSearch = vi.fn();
vi.mock("@/hooks/assets", () => ({
  useAssetSearch: () => useAssetSearch(),
}));

const mutateAsync = vi.fn<(b: unknown) => Promise<unknown>>(() =>
  Promise.resolve({}),
);
const updatePortfolioMutate = vi.fn();
const lookupAsset = vi.fn();

vi.mock("@/hooks/portfolios", () => ({
  useAddHolding: () => ({
    mutateAsync,
  }),
  useUpdatePortfolio: () => ({
    mutateAsync: updatePortfolioMutate,
  }),
}));

vi.mock("@/lib/api/assets", () => ({
  lookupAsset: (...args: unknown[]) => lookupAsset(...args),
}));

import { AddHoldingForm } from "./add-holding-form";

const ASSET = {
  id: 10,
  ticker: "005930",
  nameKo: "삼성전자",
  nameEn: "Samsung",
  currency: "KRW",
  market: "KOSPI",
  assetType: "stock",
};

beforeEach(() => {
  useAssetSearch.mockReset();
  mutateAsync.mockClear();
});

describe("AddHoldingForm", () => {
  it("검색 결과를 보여주고, 선택 후 수량/상대 비중 입력으로 추가한다", async () => {
    useAssetSearch.mockReturnValue({ data: { items: [ASSET] }, isFetching: false });
    const onAdded = vi.fn();
    const user = userEvent.setup();
    render(
      <AddHoldingForm portfolioId="p1" currency="KRW" onAdded={onAdded} />,
    );

    await user.type(screen.getByLabelText("종목 검색"), "삼성");
    // 검색 결과 선택
    await user.click(screen.getByRole("button", { name: /삼성전자/ }));

    // 수량/상대 비중 입력
    await user.clear(screen.getByLabelText("수량"));
    await user.type(screen.getByLabelText("수량"), "10");
    const weight = screen.getByRole("spinbutton", { name: /상대 비중/ });
    await user.clear(weight);
    await user.type(weight, "5");
    await user.click(screen.getByRole("button", { name: "추가" }));

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    const body = mutateAsync.mock.calls[0][0] as Record<string, unknown>;
    expect(body.assetId).toBe(10);
    expect(body.quantity).toBe(10);
    expect(body.weight).toBe(5);
    expect(onAdded).toHaveBeenCalled();
  });

  it("상대 비중 감소 화살표로 0.5를 선택해 추가한다", async () => {
    useAssetSearch.mockReturnValue({ data: { items: [ASSET] }, isFetching: false });
    const user = userEvent.setup();
    render(<AddHoldingForm portfolioId="p1" currency="KRW" />);

    await user.type(screen.getByLabelText("종목 검색"), "삼성");
    await user.click(screen.getByRole("button", { name: /삼성전자/ }));

    // 기본 상대 비중 1 → 감소 화살표 한 번 → 0.5
    await user.click(screen.getByRole("button", { name: "상대 비중 감소" }));
    await user.click(screen.getByRole("button", { name: "추가" }));

    expect(mutateAsync).toHaveBeenCalledTimes(1);
    const body = mutateAsync.mock.calls[0][0] as Record<string, unknown>;
    expect(body.weight).toBe(0.5);
  });

  it("종목을 선택하지 않으면 추가 폼이 보이지 않는다", () => {
    useAssetSearch.mockReturnValue({ data: { items: [] }, isFetching: false });
    render(<AddHoldingForm portfolioId="p1" currency="KRW" />);
    expect(screen.queryByLabelText("수량")).not.toBeInTheDocument();
  });

  it("[회귀] 티커 직접 조회 실패 후 검색 결과를 클릭하면 에러 메시지가 사라진다", async () => {
    // 먼저 검색 결과 없음으로 시작해서 lookup 실패
    useAssetSearch.mockReturnValue({ data: { items: [] }, isFetching: false });
    lookupAsset.mockRejectedValueOnce(new Error("종목을 찾을 수 없습니다. 티커를 다시 확인해 주세요."));
    const user = userEvent.setup();
    render(<AddHoldingForm portfolioId="p1" currency="KRW" />);

    await user.type(screen.getByLabelText("종목 검색"), "INVALID");
    await user.click(screen.getByRole("button", { name: /티커로 직접 조회/ }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    // 이제 검색 결과가 있는 상태로 변경하고 결과 클릭
    useAssetSearch.mockReturnValue({ data: { items: [ASSET] }, isFetching: false });
    await user.clear(screen.getByLabelText("종목 검색"));
    await user.type(screen.getByLabelText("종목 검색"), "삼성");
    await user.click(screen.getByRole("button", { name: /삼성전자/ }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("[회귀] 티커 직접 조회 실패 후 변경 버튼을 클릭하면 에러 메시지가 사라진다", async () => {
    // lookup 성공으로 종목 선택 상태 진입
    useAssetSearch.mockReturnValue({ data: { items: [] }, isFetching: false });
    lookupAsset.mockResolvedValueOnce(ASSET);
    const user = userEvent.setup();
    render(<AddHoldingForm portfolioId="p1" currency="KRW" />);

    await user.type(screen.getByLabelText("종목 검색"), "005930");
    await user.click(screen.getByRole("button", { name: /티커로 직접 조회/ }));
    // 종목 선택 후 추가 제출 실패로 에러 발생 시뮬레이션
    mutateAsync.mockRejectedValueOnce(new Error("서버 오류"));
    await user.click(screen.getByRole("button", { name: "추가" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    // 변경 버튼 클릭
    await user.click(screen.getByRole("button", { name: "변경" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("[회귀] 티커 직접 조회 실패 후 검색어를 다시 입력하면 에러 메시지가 사라진다", async () => {
    useAssetSearch.mockReturnValue({ data: { items: [] }, isFetching: false });
    lookupAsset.mockRejectedValueOnce(new Error("종목을 찾을 수 없습니다. 티커를 다시 확인해 주세요."));
    const user = userEvent.setup();
    render(<AddHoldingForm portfolioId="p1" currency="KRW" />);

    await user.type(screen.getByLabelText("종목 검색"), "INVALID");
    await user.click(screen.getByRole("button", { name: /티커로 직접 조회/ }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    // 검색어 재입력
    await user.type(screen.getByLabelText("종목 검색"), "삼성");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

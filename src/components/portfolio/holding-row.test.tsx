import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const updateMutate = vi.fn();
const toggleMutate = vi.fn();
const deleteMutate = vi.fn();
const updatePortfolioMutate = vi.fn();
vi.mock("@/hooks/portfolios", () => ({
  useUpdateHolding: () => ({ mutate: updateMutate }),
  useToggleLongTerm: () => ({ mutate: toggleMutate }),
  useDeleteHolding: () => ({ mutate: deleteMutate }),
  useUpdatePortfolio: () => ({ mutate: updatePortfolioMutate }),
}));

vi.mock("@/hooks/notes", () => ({
  useAssetNotes: () => ({ data: undefined }),
  useCreateHoldingNote: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateHoldingNote: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteHoldingNote: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { HoldingRow } from "./holding-row";
import type { HoldingBrief } from "@/types/api";

const HOLDING: HoldingBrief = {
  id: 7,
  displayOrder: 0,
  assetId: 10,
  ticker: "005930",
  nameKo: "삼성전자",
  nameEn: null,
  currency: "KRW",
  quantity: 10,
  weight: 5,
  absTargetPct: 0,
  isLongTerm: false,
  currentPrice: 70000,
  currentValue: 700000,
  priceFetchedAt: "",
};

const BUY_STATUS = {
  holdingId: 7,
  assetId: 10,
  ticker: "005930",
  nameKo: "삼성전자",
  nameEn: null,
  quantity: 10,
  currentPrice: 70000,
  currentValue: 700000,
  weight: 5,
  isLongTerm: false,
  targetPct: 50,
  actualPct: 41,
  deviationPct: -9,
  action: "BUY" as const,
  actionShares: 3,
  actionValue: 210000,
};

function renderRow(holding = HOLDING) {
  return render(
    <ul>
      <HoldingRow portfolioId="p1" holding={holding} currency="KRW" />
    </ul>,
  );
}

beforeEach(() => {
  updateMutate.mockClear();
  toggleMutate.mockClear();
  deleteMutate.mockClear();
});

describe("HoldingRow (인라인)", () => {
  it("수량을 바꾸면 onBlur에 holdingId와 함께 저장한다", async () => {
    const user = userEvent.setup();
    renderRow();
    const qty = screen.getByLabelText(/수량/);
    await user.clear(qty);
    await user.type(qty, "20");
    await user.tab();
    expect(updateMutate).toHaveBeenCalledWith({
      holdingId: 7,
      body: { quantity: 20 },
    });
  });

  it("상대 비중 증가 화살표를 누르면 즉시 저장한다", async () => {
    const user = userEvent.setup();
    renderRow(); // weight=5
    await user.click(screen.getByRole("button", { name: "상대 비중 증가" }));
    expect(updateMutate).toHaveBeenCalledWith({
      holdingId: 7,
      body: { weight: 6 },
    });
  });

  it("상대 비중 1에서 감소 화살표로 0.5까지 내릴 수 있다", async () => {
    const user = userEvent.setup();
    renderRow({ ...HOLDING, weight: 1 });
    await user.click(screen.getByRole("button", { name: "상대 비중 감소" }));
    expect(updateMutate).toHaveBeenCalledWith({
      holdingId: 7,
      body: { weight: 0.5 },
    });
  });

  it("상대 비중를 직접 입력하면 onBlur에 저장한다", async () => {
    const user = userEvent.setup();
    renderRow();
    const weight = screen.getByRole("spinbutton", { name: /상대 비중/ });
    await user.clear(weight);
    await user.type(weight, "12");
    await user.tab();
    expect(updateMutate).toHaveBeenCalledWith({
      holdingId: 7,
      body: { weight: 12 },
    });
  });

  it("dragHandle을 주면 행에 함께 렌더한다", () => {
    render(
      <ul>
        <HoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          dragHandle={<button>순서 변경</button>}
        />
      </ul>,
    );
    expect(
      screen.getByRole("button", { name: "순서 변경" }),
    ).toBeInTheDocument();
  });

  it("장기보유 토글을 호출한다", async () => {
    const user = userEvent.setup();
    renderRow();
    await user.click(screen.getByRole("button", { name: "제외" }));
    expect(toggleMutate).toHaveBeenCalledWith(7);
  });

  it("가격이 없으면 '가격 조회 중'을 표시한다", () => {
    renderRow({ ...HOLDING, currentPrice: null, currentValue: null });
    expect(screen.getByText("가격 조회 중")).toBeInTheDocument();
  });

  it("1주당 가격(currentPrice)을 평가액과 함께 표시한다", () => {
    renderRow(); // currentPrice 70000, currentValue 700000
    // 총 평가액
    expect(screen.getByText("₩700,000")).toBeInTheDocument();
    // 1주당 가격
    expect(screen.getByText(/주당/)).toHaveTextContent("₩70,000");
  });

  it("props의 holding이 업데이트되면 입력 필드의 값도 갱신된다", () => {
    const { rerender } = render(
      <ul>
        <HoldingRow portfolioId="p1" holding={HOLDING} currency="KRW" />
      </ul>
    );
    const qtyInput = screen.getByLabelText(/수량/) as HTMLInputElement;
    const weightInput = screen.getByRole("spinbutton", {
      name: /상대 비중/,
    }) as HTMLInputElement;
    expect(qtyInput.value).toBe("10");
    expect(weightInput.value).toBe("5");

    const updatedHolding = { ...HOLDING, quantity: 20, weight: 8 };
    rerender(
      <ul>
        <HoldingRow portfolioId="p1" holding={updatedHolding} currency="KRW" />
      </ul>
    );
    
    const updatedQtyInput = screen.getByLabelText(/수량/) as HTMLInputElement;
    const updatedWeightInput = screen.getByRole("spinbutton", {
      name: /상대 비중/,
    }) as HTMLInputElement;
    expect(updatedQtyInput.value).toBe("20");
    expect(updatedWeightInput.value).toBe("8");
  });
});

describe.skip("HoldingRow 체크박스 (부분 리밸런싱)", () => {
  // 부분 리밸런싱 기능 구현 예정 — 아직 HoldingRow에 미존재 props를 사전 정의
  const FutureHoldingRow = HoldingRow as React.ComponentType<
    React.ComponentProps<typeof HoldingRow> & {
      excluded?: boolean;
      onToggleExclude?: (holdingId: number) => void;
    }
  >;

  it("BUY/SELL 액션이 있는 종목에 체크박스가 렌더된다", () => {
    render(
      <ul>
        <FutureHoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          holdingStatus={BUY_STATUS}
          excluded={false}
          onToggleExclude={vi.fn()}
        />
      </ul>,
    );
    expect(
      screen.getByRole("checkbox", { name: /삼성전자.*리밸런싱에 포함/i }),
    ).toBeInTheDocument();
  });

  it("기본값은 체크됨(포함 상태)이다", () => {
    render(
      <ul>
        <FutureHoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          holdingStatus={BUY_STATUS}
          excluded={false}
          onToggleExclude={vi.fn()}
        />
      </ul>,
    );
    expect(
      screen.getByRole("checkbox", { name: /삼성전자.*리밸런싱에 포함/i }),
    ).toBeChecked();
  });

  it("excluded=true이면 체크 해제 상태다", () => {
    render(
      <ul>
        <FutureHoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          holdingStatus={BUY_STATUS}
          excluded={true}
          onToggleExclude={vi.fn()}
        />
      </ul>,
    );
    expect(
      screen.getByRole("checkbox", { name: /삼성전자.*리밸런싱에 포함/i }),
    ).not.toBeChecked();
  });

  it("체크박스 클릭 시 onToggleExclude가 holdingId로 호출된다", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(
      <ul>
        <FutureHoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          holdingStatus={BUY_STATUS}
          excluded={false}
          onToggleExclude={onToggle}
        />
      </ul>,
    );
    await user.click(
      screen.getByRole("checkbox", { name: /삼성전자.*리밸런싱에 포함/i }),
    );
    expect(onToggle).toHaveBeenCalledWith(7);
  });

  it("action=HOLD인 종목에는 체크박스가 없다", () => {
    render(
      <ul>
        <FutureHoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          holdingStatus={{ ...BUY_STATUS, action: "HOLD" }}
          excluded={false}
          onToggleExclude={vi.fn()}
        />
      </ul>,
    );
    expect(
      screen.queryByRole("checkbox"),
    ).not.toBeInTheDocument();
  });

  it("holdingStatus가 없으면 체크박스가 없다", () => {
    renderRow();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  describe("절대 비중 모드 (ABSOLUTE)", () => {
    it("weightMode='absolute'일 때 상대 비중 피커 대신 퍼센트 입력 필드를 렌더링한다", () => {
      render(
        <ul>
          <HoldingRow
            portfolioId="p1"
            holding={{ ...HOLDING, absTargetPct: 35.5 }}
            currency="KRW"
            weightMode="absolute"
            holdingStatus={BUY_STATUS}
          />
        </ul>
      );

      expect(screen.queryByRole("button", { name: "상대 비중 증가" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "상대 비중 감소" })).not.toBeInTheDocument();

      const pctInput = screen.getByLabelText("목표 비중 (%)") as HTMLInputElement;
      expect(pctInput).toBeInTheDocument();
      expect(pctInput.value).toBe("35.5");
    });

    it("퍼센트 값을 변경하면 onTargetPctChange 콜백을 호출한다", async () => {
      const onTargetPctChange = vi.fn();
      const user = userEvent.setup();
      render(
        <ul>
          <HoldingRow
            portfolioId="p1"
            holding={{ ...HOLDING, absTargetPct: 35.5 }}
            currency="KRW"
            weightMode="absolute"
            holdingStatus={BUY_STATUS}
            onTargetPctChange={onTargetPctChange}
          />
        </ul>
      );

      const pctInput = screen.getByLabelText("목표 비중 (%)");
      await user.clear(pctInput);
      await user.type(pctInput, "40");
      await user.tab();

      expect(onTargetPctChange).toHaveBeenCalledWith(HOLDING.id, 40);
    });
  });
});

describe("로딩 스켈레톤", () => {
  it("holdingStatus가 없고 장기보유 종목이 아닐 때 스켈레톤 UI를 렌더링한다", () => {
    const { container } = render(
      <ul>
        <HoldingRow
          portfolioId="p1"
          holding={HOLDING}
          currency="KRW"
          holdingStatus={null}
        />
      </ul>
    );

    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBeGreaterThanOrEqual(2);
  });

  it("장기보유 종목인 경우 holdingStatus가 없어도 스켈레톤을 렌더링하지 않는다", () => {
    const { container } = render(
      <ul>
        <HoldingRow
          portfolioId="p1"
          holding={{ ...HOLDING, isLongTerm: true }}
          currency="KRW"
          holdingStatus={null}
        />
      </ul>
    );

    const skeletons = container.querySelectorAll('[data-slot="skeleton"]');
    expect(skeletons.length).toBe(0);
  });
});




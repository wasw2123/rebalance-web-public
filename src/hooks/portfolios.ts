"use client";

/**
 * 포트폴리오/보유종목 React Query 훅.
 * 조회는 useQuery, 변경은 useMutation으로 감싸고 성공 시 관련 캐시를 무효화한다.
 * 보유종목 변경은 부모 포트폴리오 상세(+목록 합계)를 무효화한다.
 */
import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";

import * as portfoliosApi from "@/lib/api/portfolios";
import { applyOrder } from "@/lib/holdings";
import { getErrorMessage } from "@/lib/errors";
import { queryKeys } from "./queryKeys";
import type {
  CreatePortfolioRequest,
  UpdatePortfolioRequest,
  AddHoldingRequest,
  UpdateHoldingRequest,
  SimulateRequest,
  PortfolioDetailResponse,
} from "@/types/api";

function invalidatePortfolio(qc: QueryClient, portfolioId: string) {
  qc.invalidateQueries({ queryKey: queryKeys.portfolios.detail(portfolioId) });
  qc.invalidateQueries({ queryKey: queryKeys.portfolios.lists() });
  qc.invalidateQueries({ queryKey: queryKeys.portfolios.status(portfolioId) });
}

export function usePortfolios() {
  return useQuery({
    queryKey: queryKeys.portfolios.lists(),
    queryFn: portfoliosApi.listPortfolios,
  });
}

export function usePortfolio(id: string) {
  return useQuery({
    queryKey: queryKeys.portfolios.detail(id),
    queryFn: () => portfoliosApi.getPortfolio(id),
    enabled: id.length > 0,
  });
}

export function useCreatePortfolio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreatePortfolioRequest) =>
      portfoliosApi.createPortfolio(body),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.portfolios.lists() }),
  });
}

export function useUpdatePortfolio(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdatePortfolioRequest) =>
      portfoliosApi.updatePortfolio(id, body),
    onSuccess: () => invalidatePortfolio(qc, id),
  });
}

export function useDeletePortfolio() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => portfoliosApi.deletePortfolio(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.portfolios.all }),
  });
}

export function useAddHolding(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AddHoldingRequest) =>
      portfoliosApi.addHolding(portfolioId, body),
    onSuccess: () => invalidatePortfolio(qc, portfolioId),
  });
}

export function useUpdateHolding(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      holdingId,
      body,
    }: {
      holdingId: number;
      body: UpdateHoldingRequest;
    }) => portfoliosApi.updateHolding(portfolioId, holdingId, body),
    onSuccess: () => invalidatePortfolio(qc, portfolioId),
  });
}

export function useDeleteHolding(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (holdingId: number) =>
      portfoliosApi.deleteHolding(portfolioId, holdingId),
    onSuccess: () => invalidatePortfolio(qc, portfolioId),
  });
}

export function useRefreshPrices(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => portfoliosApi.refreshPrices(portfolioId),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: queryKeys.portfolios.detail(portfolioId),
      }),
  });
}

/**
 * 보유 종목 재정렬. 드래그 결과(전체 holding ID 순서)를 PUT으로 보낸다.
 * onMutate에서 상세 캐시를 낙관적으로 재배열해 드롭 즉시 순서가 반영되게 하고,
 * 실패 시 롤백, 성공 시 서버가 준 권위 응답으로 교체한다. 합계는 안 바뀌므로 목록은 건드리지 않는다.
 */
export function useReorderHoldings(portfolioId: string) {
  const qc = useQueryClient();
  const detailKey = queryKeys.portfolios.detail(portfolioId);
  return useMutation({
    mutationFn: (holdingIds: number[]) =>
      portfoliosApi.reorderHoldings(portfolioId, holdingIds),
    onMutate: async (holdingIds: number[]) => {
      await qc.cancelQueries({ queryKey: detailKey });
      const previous = qc.getQueryData<PortfolioDetailResponse>(detailKey);
      if (previous) {
        qc.setQueryData<PortfolioDetailResponse>(detailKey, {
          ...previous,
          holdings: applyOrder(previous.holdings, holdingIds),
        });
      }
      return { previous };
    },
    onError: (_err, _ids, context) => {
      if (context?.previous) qc.setQueryData(detailKey, context.previous);
    },
    onSuccess: (data) => qc.setQueryData(detailKey, data),
  });
}

export function useToggleLongTerm(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (holdingId: number) =>
      portfoliosApi.toggleLongTerm(portfolioId, holdingId),
    onSuccess: () => invalidatePortfolio(qc, portfolioId),
  });
}

/**
 * 괴리율 현황 조회. /status 진입 시 가격 lazy refresh가 함께 일어나므로,
 * 성공하면 상세(가격 캐시 반영)도 무효화해 두 화면을 동기화한다.
 */
export function usePortfolioStatus(id: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.portfolios.status(id),
    queryFn: async () => {
      const status = await portfoliosApi.getPortfolioStatus(id);
      qc.invalidateQueries({ queryKey: queryKeys.portfolios.detail(id) });
      return status;
    },
    enabled: id.length > 0,
  });
}

/** 리밸런싱 가이드의 BUY/SELL 추천 수량을 전체 종목에 일괄 적용한다.
 *  수량 변경과 동시에 현금 잔액도 갱신한다(BUY: 지출, SELL: 수입). */
export function useApplyRebalanceGuide(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      updates,
      newCashBalance,
    }: {
      updates: Array<{ holdingId: number; quantity: number }>;
      newCashBalance?: number;
    }) =>
      Promise.all([
        ...updates.map(({ holdingId, quantity }) =>
          portfoliosApi.updateHolding(portfolioId, holdingId, { quantity }),
        ),
        ...(newCashBalance != null
          ? [portfoliosApi.updatePortfolio(portfolioId, { cashBalance: newCashBalance })]
          : []),
      ]),
    onSuccess: () => {
      invalidatePortfolio(qc, portfolioId);
      toast.warning("현금 잔액을 확인해주세요", {
        description: "실제 체결 가격은 가이드와 다를 수 있습니다.",
        duration: 10_000,
      });
    },
  });
}

/** 추가 불입 시뮬레이션 — 조회성 변경이라 캐시는 건드리지 않고 결과만 반환한다. */
export function useSimulate(portfolioId: string) {
  return useMutation({
    mutationFn: (body: SimulateRequest) =>
      portfoliosApi.simulatePortfolio(portfolioId, body),
  });
}

/** 일간 스냅샷(트렌드 그래프용) 조회 */
export function useSnapshots(portfolioId: string) {
  return useQuery({
    queryKey: [...queryKeys.portfolios.detail(portfolioId), "snapshots"],
    queryFn: () => portfoliosApi.getSnapshots(portfolioId),
    enabled: !!portfolioId,
  });
}

/** 메모 목록 조회 */
export function useMemos(portfolioId: string) {
  return useQuery({
    queryKey: [...queryKeys.portfolios.detail(portfolioId), "memos"],
    queryFn: () => portfoliosApi.getMemos(portfolioId),
    enabled: !!portfolioId,
  });
}

/** 메모 생성 */
export function useCreateMemo(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: import("@/types/api").CreateMemoRequest) =>
      portfoliosApi.createMemo(portfolioId, body),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: [...queryKeys.portfolios.detail(portfolioId), "memos"],
      });
      toast.success("메모가 추가되었습니다.");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** 메모 수정 */
export function useUpdateMemo(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memoId, body }: { memoId: number; body: import("@/types/api").UpdateMemoRequest }) =>
      portfoliosApi.updateMemo(portfolioId, memoId, body),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: [...queryKeys.portfolios.detail(portfolioId), "memos"],
      });
      toast.success("메모가 수정되었습니다.");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

/** 메모 삭제 */
export function useDeleteMemo(portfolioId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (memoId: number) => portfoliosApi.deleteMemo(portfolioId, memoId),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: [...queryKeys.portfolios.detail(portfolioId), "memos"],
      });
      toast.success("메모가 삭제되었습니다.");
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });
}

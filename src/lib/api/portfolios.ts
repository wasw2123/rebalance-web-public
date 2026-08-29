/**
 * 포트폴리오/보유종목 API — `lib/api/client` 위에 엔드포인트를 얇게 감싼다.
 * 전부 Bearer + 이메일 인증 필요(ARCHITECTURE) → 기본 auth(true)로 토큰을 첨부한다.
 */
import { api } from "@/lib/api/client";
import type {
  PortfolioSummary,
  PortfolioDetailResponse,
  HoldingBrief,
  CreatePortfolioRequest,
  UpdatePortfolioRequest,
  AddHoldingRequest,
  UpdateHoldingRequest,
  PortfolioStatus,
  SimulateRequest,
  SimulateResponse,
} from "@/types/api";

export function listPortfolios(): Promise<PortfolioSummary[]> {
  return api.get<PortfolioSummary[]>("/portfolios");
}

export function getPortfolio(id: string): Promise<PortfolioDetailResponse> {
  return api.get<PortfolioDetailResponse>(`/portfolios/${id}`);
}

export function createPortfolio(
  body: CreatePortfolioRequest,
): Promise<PortfolioDetailResponse> {
  return api.post<PortfolioDetailResponse>("/portfolios", body);
}

export function updatePortfolio(
  id: string,
  body: UpdatePortfolioRequest,
): Promise<PortfolioDetailResponse> {
  return api.patch<PortfolioDetailResponse>(`/portfolios/${id}`, body);
}

export function deletePortfolio(id: string): Promise<void> {
  return api.delete<void>(`/portfolios/${id}`);
}

export function addHolding(
  portfolioId: string,
  body: AddHoldingRequest,
): Promise<HoldingBrief> {
  return api.post<HoldingBrief>(`/portfolios/${portfolioId}/holdings`, body);
}

export function updateHolding(
  portfolioId: string,
  holdingId: number,
  body: UpdateHoldingRequest,
): Promise<HoldingBrief> {
  return api.patch<HoldingBrief>(
    `/portfolios/${portfolioId}/holdings/${holdingId}`,
    body,
  );
}

export function deleteHolding(
  portfolioId: string,
  holdingId: number,
): Promise<void> {
  return api.delete<void>(`/portfolios/${portfolioId}/holdings/${holdingId}`);
}

/**
 * 보유 종목 가격 lazy refresh 트리거.
 * 가격은 /status·/simulate 진입점에서만 갱신되므로(ARCHITECTURE), 상세에서 가격이
 * 비어 있을 때 /status를 호출해 캐시를 채운 뒤 상세를 재조회한다. 응답 본문은 사용하지 않는다.
 */
export function refreshPrices(portfolioId: string): Promise<unknown> {
  return api.get<unknown>(`/portfolios/${portfolioId}/status`);
}

/** 장기보유 토글 — body 없이 현재값을 반전한다(ARCHITECTURE). */
export function toggleLongTerm(
  portfolioId: string,
  holdingId: number,
): Promise<HoldingBrief> {
  return api.patch<HoldingBrief>(
    `/portfolios/${portfolioId}/holdings/${holdingId}/long-term`,
  );
}

/**
 * 보유 종목 표시 순서 재정렬. 드래그앤드롭 결과를 전체 holding ID 배열로 한 번에 보낸다.
 * holdingIds는 그 포트폴리오의 **전체** 보유 종목과 정확히 일치해야 한다(누락·추가·중복 불가).
 * 어긋나면 422 PORTFOLIO_HOLDING_ORDER_INVALID. 응답은 재정렬된 상세 전체.
 */
export function reorderHoldings(
  portfolioId: string,
  holdingIds: number[],
): Promise<PortfolioDetailResponse> {
  return api.put<PortfolioDetailResponse>(
    `/portfolios/${portfolioId}/holdings/order`,
    { holdingIds },
  );
}

/** 괴리율 + 매매 가이드 조회. 진입 시 가격 lazy refresh가 함께 일어난다(ARCHITECTURE). */
export function getPortfolioStatus(id: string): Promise<PortfolioStatus> {
  return api.get<PortfolioStatus>(`/portfolios/${id}/status`);
}

/** 추가 불입 시뮬레이션 — 추가 현금 기준 풀 리밸런싱 가이드를 미리 본다. */
export function simulatePortfolio(
  id: string,
  body: SimulateRequest,
): Promise<SimulateResponse> {
  return api.post<SimulateResponse>(`/portfolios/${id}/simulate`, body);
}

/** 
 * 일간 스냅샷 조회 (오래된 순)
 */
export function getSnapshots(id: string): Promise<import("@/types/api").PortfolioSnapshotResponse[]> {
  return api.get<import("@/types/api").PortfolioSnapshotResponse[]>(`/portfolios/${id}/snapshots`);
}

/**
 * 메모 조회 (memoDate 오름차순, id 오름차순)
 */
export function getMemos(id: string): Promise<import("@/types/api").PortfolioHistoryMemoResponse[]> {
  return api.get<import("@/types/api").PortfolioHistoryMemoResponse[]>(`/portfolios/${id}/memos`);
}

/**
 * 메모 생성
 */
export function createMemo(id: string, body: import("@/types/api").CreateMemoRequest): Promise<import("@/types/api").PortfolioHistoryMemoResponse> {
  return api.post<import("@/types/api").PortfolioHistoryMemoResponse>(`/portfolios/${id}/memos`, body);
}

/**
 * 메모 수정
 */
export function updateMemo(id: string, memoId: number, body: import("@/types/api").UpdateMemoRequest): Promise<import("@/types/api").PortfolioHistoryMemoResponse> {
  return api.patch<import("@/types/api").PortfolioHistoryMemoResponse>(`/portfolios/${id}/memos/${memoId}`, body);
}

/**
 * 메모 삭제
 */
export function deleteMemo(id: string, memoId: number): Promise<void> {
  return api.delete(`/portfolios/${id}/memos/${memoId}`);
}

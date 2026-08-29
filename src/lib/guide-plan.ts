/**
 * 리밸런싱 가이드 실행 계획 빌더.
 * portfolio-detail.tsx에서 순수 함수로 분리해 단위 테스트 가능하게 함.
 *
 * holdingStatus.holdingId와 HoldingBrief.id는 동일 값이라는 전제로 동작한다.
 * (portfolio-detail.tsx의 holdingStatusMap이 h.holdingId를 키로 쓰고,
 *  sortable-holding-list.tsx가 holdingStatusMap?.get(holding.id)로 조회하는 기존 전제와 일치)
 */
import { toNumber } from "@/lib/format";
import type { PortfolioDetailResponse, PortfolioStatus } from "@/types/api";

/**
 * 리밸런싱 가이드를 "일괄 적용" 실행 계획으로 변환(한 번의 순회).
 *
 * @param portfolio - 포트폴리오 상세 (종목 목록·현금 잔액)
 * @param status - 리밸런싱 상태 (액션·수량·금액 가이드)
 * @param excludedIds - 제외할 holdingId 집합 (부분 리밸런싱). stale ID는 무시됨.
 * @returns 실행 계획 or null (portfolio/status 미로딩)
 *
 * - updates: BUY/SELL 종목의 변경 후 수량
 * - cashBalance: 적용 후 예상 현금 (BUY→지출, SELL→수입; actionValue는 항상 양수 크기)
 */
export function buildGuidePlan(
  portfolio: PortfolioDetailResponse | null,
  status: PortfolioStatus | null,
  excludedIds: Set<number>,
): { updates: Array<{ holdingId: number; quantity: number }>; cashBalance: number } | null {
  if (!portfolio || !status) return null;

  const qtyMap = new Map(portfolio.holdings.map((h) => [h.id, h.quantity]));

  // 현재 status.holdings의 유효한 id 집합 (stale excludedId 필터용)
  const validHoldingIds = new Set(status.holdings.map((h) => h.holdingId));

  let cashDelta = 0;
  const updates = status.holdings.flatMap((h) => {
    if (h.action == null || h.action === "HOLD" || h.actionShares == null) return [];
    // 제외 집합에 있고, 현재 유효한 holdingId인 경우에만 제외
    if (excludedIds.has(h.holdingId) && validHoldingIds.has(h.holdingId)) return [];

    if (h.actionValue != null) {
      const value = toNumber(h.actionValue);
      cashDelta += h.action === "BUY" ? -value : value;
    }
    const current = qtyMap.get(h.holdingId) ?? 0;
    return [{ holdingId: h.holdingId, quantity: Math.max(0, current + h.actionShares) }];
  });

  const cashBalance = Math.max(0, toNumber(portfolio.cashBalance) + cashDelta);
  return { updates, cashBalance };
}

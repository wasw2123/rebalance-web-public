/**
 * 보유 종목 표시 로직 헬퍼.
 * 서버는 항상 displayOrder 순으로 정렬해 내려주므로 클라이언트는 재정렬하지 않는다.
 * 여기서는 (1) 장기보유 분리 표시, (2) 드래그 결과의 낙관적 재배열만 다룬다.
 */

/** 장기보유 여부로 나눈다. 받은 순서를 그대로 보존(서버 정렬 신뢰). */
export function partitionHoldings<T extends { isLongTerm: boolean }>(
  holdings: readonly T[],
): { active: T[]; longTerm: T[] } {
  const active: T[] = [];
  const longTerm: T[] = [];
  for (const h of holdings) {
    (h.isLongTerm ? longTerm : active).push(h);
  }
  return { active, longTerm };
}

/**
 * orderedIds 순서로 재배열하고 displayOrder를 0부터 다시 매긴다(낙관적 업데이트용).
 * orderedIds에 없는 종목은 제외한다(재정렬 API는 전체 ID 전송이 전제).
 */
export function applyOrder<T extends { id: number; displayOrder: number }>(
  holdings: readonly T[],
  orderedIds: number[],
): T[] {
  const byId = new Map(holdings.map((h) => [h.id, h]));
  return orderedIds
    .map((id, index) => {
      const h = byId.get(id);
      return h ? { ...h, displayOrder: index } : undefined;
    })
    .filter((h): h is T => h != null);
}

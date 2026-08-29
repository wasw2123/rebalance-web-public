"use client";

/**
 * 종목 검색 훅 — q가 비어 있으면 비활성(불필요한 요청 방지).
 * debounce는 호출 측(AddHoldingModal)에서 q를 지연 갱신하는 방식으로 처리한다.
 */
import { useQuery } from "@tanstack/react-query";

import { searchAssets } from "@/lib/api/assets";
import { queryKeys } from "./queryKeys";
import type { Currency } from "@/types/api";

export function useAssetSearch(q: string, currency?: Currency) {
  const query = q.trim();
  return useQuery({
    queryKey: queryKeys.assets.search(query, currency),
    queryFn: () => searchAssets({ q: query, currency }),
    enabled: query.length > 0,
  });
}

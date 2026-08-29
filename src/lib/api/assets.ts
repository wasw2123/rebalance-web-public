/**
 * 종목 API — 검색/직접 조회. Bearer 필요 → 기본 auth(true).
 */
import { api } from "@/lib/api/client";
import type {
  AssetSearchResponse,
  AssetDetailResponse,
  Currency,
} from "@/types/api";

/** 종목 검색 (q는 필수, currency로 통화 필터). */
export function searchAssets(params: {
  q: string;
  currency?: Currency;
}): Promise<AssetSearchResponse> {
  const qs = new URLSearchParams({ q: params.q });
  if (params.currency) qs.set("currency", params.currency);
  return api.get<AssetSearchResponse>(`/assets/search?${qs.toString()}`);
}

/** 티커 직접 조회 + 자동 등록 (검색에 없는 종목 보완용). */
export function lookupAsset(params: {
  ticker: string;
  market?: string;
}): Promise<AssetDetailResponse> {
  const qs = new URLSearchParams({ ticker: params.ticker });
  if (params.market) qs.set("market", params.market);
  return api.get<AssetDetailResponse>(`/assets/lookup?${qs.toString()}`);
}

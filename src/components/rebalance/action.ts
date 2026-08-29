import type { RebalanceAction } from "@/types/api";

/** 매매 액션 한글 라벨 (현황·시뮬레이션 공용) */
export const ACTION_LABEL: Record<RebalanceAction, string> = {
  BUY: "매수",
  SELL: "매도",
  HOLD: "유지",
};

/** 액션별 색 — 매수=success, 매도=danger, 유지=보조 텍스트 (UI_GUIDE) */
export const ACTION_CLASS: Record<RebalanceAction, string> = {
  BUY: "text-success",
  SELL: "text-danger",
  HOLD: "text-text-secondary",
};

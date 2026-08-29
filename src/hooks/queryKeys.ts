/**
 * React Query 키 팩토리 — 무효화 범위를 일관되게 관리한다.
 * detail/list 키가 모두 `portfolios.all` 접두사를 공유하므로,
 * all 무효화 한 번으로 목록·상세를 함께 갱신할 수 있다.
 */
export const queryKeys = {
  portfolios: {
    all: ["portfolios"] as const,
    lists: () => ["portfolios", "list"] as const,
    detail: (id: string) => ["portfolios", "detail", id] as const,
    status: (id: string) => ["portfolios", "status", id] as const,
  },
  assets: {
    all: ["assets"] as const,
    search: (q: string, currency?: string) =>
      ["assets", "search", q, currency ?? null] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: () => ["notifications", "list"] as const,
    unreadCount: () => ["notifications", "unread-count"] as const,
  },
  userConfig: ["user", "config"] as const,
  holdingNotes: {
    all: ["holdingNotes"] as const,
    byAsset: (assetId: number) => ["holdingNotes", "asset", assetId] as const,
    user: () => ["holdingNotes", "user"] as const,
  },
} as const;

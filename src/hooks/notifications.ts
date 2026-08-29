"use client";

/**
 * 알림 React Query 훅.
 * 목록은 커서 기반 useInfiniteQuery, 미읽음 수는 가벼운 폴링 useQuery.
 * 읽음 처리(단건/전체)는 mutation 후 목록·미읽음 수를 함께 무효화한다.
 */
import {
  useQuery,
  useMutation,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";

import * as notificationsApi from "@/lib/api/notifications";
import { queryKeys } from "./queryKeys";

/** 한 페이지 크기 (백엔드 기본과 무관하게 명시적으로 요청). */
const PAGE_SIZE = 20;

/** 알림 목록 — 커서 페이지네이션. hasNext일 때만 nextCursor를 다음 pageParam으로 쓴다. */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: queryKeys.notifications.list(),
    queryFn: ({ pageParam }) =>
      notificationsApi.listNotifications(pageParam ?? undefined, PAGE_SIZE),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.hasNext ? last.nextCursor : undefined),
  });
}

/** 미읽음 알림 수 — 60초 주기로 가볍게 갱신해 뱃지를 최신으로 유지한다. */
export function useUnreadCount() {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: notificationsApi.getUnreadCount,
    refetchInterval: 60_000,
  });
}

function invalidateNotifications(
  qc: ReturnType<typeof useQueryClient>,
): void {
  qc.invalidateQueries({ queryKey: queryKeys.notifications.all });
}

/** 단건 읽음 처리 → 목록·미읽음 수 무효화. */
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => notificationsApi.markNotificationRead(id),
    onSuccess: () => invalidateNotifications(qc),
  });
}

/** 전체 읽음 처리 → 목록·미읽음 수 무효화. */
export function useMarkAllRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationsApi.markAllNotificationsRead(),
    onSuccess: () => invalidateNotifications(qc),
  });
}

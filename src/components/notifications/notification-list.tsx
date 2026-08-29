"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Settings } from "lucide-react";

import {
  useNotifications,
  useMarkRead,
  useMarkAllRead,
} from "@/hooks/notifications";
import type { NotificationItem } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NotificationRow } from "./notification-item";

/** 알림 목록 로딩 시 행 윤곽을 모사한다. */
function NotificationListSkeleton() {
  return (
    <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
      {Array.from({ length: 5 }).map((_, i) => (
        <li key={i} className="flex items-start gap-3 p-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * 알림 목록 — 커서 페이지네이션('더 보기'), 전체 읽음, 항목 클릭 시 읽음 처리 +
 * 딥링크 이동(portfolio→상세). asset 딥링크는 이동 대상이 없어 읽음 처리만 한다.
 */
export function NotificationList() {
  const router = useRouter();
  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useNotifications();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();

  const onActivate = (item: NotificationItem) => {
    if (!item.isRead) markRead.mutate(item.id);
    if (item.deeplinkType === "portfolio" && item.deeplinkId) {
      router.push(`/portfolios/${item.deeplinkId}`);
    }
  };

  const items = data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="뒤로"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-muted hover:text-text-primary"
          >
            <ArrowLeft className="size-5" />
          </button>
          <h1 className="text-xl font-bold text-text-primary">알림</h1>
        </div>
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllRead.mutate()}
            >
              전체 읽음
            </Button>
          )}
          <Link
            href="/settings/notifications"
            aria-label="알림 설정"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary hover:bg-muted hover:text-text-primary"
          >
            <Settings className="size-4" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <NotificationListSkeleton />
      ) : isError ? (
        <p
          role="alert"
          className="mt-8 text-center text-sm text-danger"
        >
          알림을 불러오지 못했습니다.
        </p>
      ) : items.length === 0 ? (
        <p className="mt-8 text-center text-sm text-text-secondary">
          아직 알림이 없습니다.
        </p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border">
            {items.map((item) => (
              <NotificationRow
                key={item.id}
                item={item}
                onActivate={onActivate}
              />
            ))}
          </ul>
          {hasNextPage && (
            <div className="mt-4 text-center">
              <Button
                variant="outline"
                size="sm"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                {isFetchingNextPage ? "불러오는 중…" : "더 보기"}
              </Button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

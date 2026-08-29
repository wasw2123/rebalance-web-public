"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { useUnreadCount } from "@/hooks/notifications";

/**
 * 헤더 알림 벨 — 미읽음 수를 뱃지로 표시하고 /notifications로 이동한다.
 * 미읽음 0이면 뱃지를 숨기고, 99 초과는 "99+"로 축약한다.
 */
export function NotificationBell() {
  const { data } = useUnreadCount();
  const count = data?.unreadCount ?? 0;

  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? `알림 (미읽음 ${count})` : "알림"}
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-muted hover:text-text-primary"
    >
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-4 text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

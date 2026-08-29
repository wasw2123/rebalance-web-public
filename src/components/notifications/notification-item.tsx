"use client";

import { TriangleAlert, Megaphone, Info, type LucideIcon } from "lucide-react";

import { formatRelativeTime } from "@/lib/format";
import type { NotificationItem as Item, NotificationType } from "@/types/api";

/**
 * 알림 타입별 아이콘·색 — 행동이 필요한 deviation_alert만 주의(warning)로 강조하고,
 * system/info는 중립색으로 두되 아이콘으로 구분한다(의미론적 색은 절제해서 쓴다).
 */
const TYPE_ICON: Record<NotificationType, LucideIcon> = {
  deviation_alert: TriangleAlert,
  system: Megaphone,
  info: Info,
};
const TYPE_ICON_CLASS: Record<NotificationType, string> = {
  deviation_alert: "text-warning",
  system: "text-text-secondary",
  info: "text-text-secondary",
};

/**
 * 알림 한 줄. 좌측에 타입 아이콘, 우측 끝에 미읽음 점. 미읽음은 강조 배경 + 굵은 제목.
 * 클릭하면 상위 onActivate가 읽음 처리·딥링크 이동을 결정한다(asset처럼 이동 대상이 없으면 읽음만).
 */
export function NotificationRow({
  item,
  onActivate,
}: {
  item: Item;
  onActivate: (item: Item) => void;
}) {
  const Icon = TYPE_ICON[item.type] ?? Info;
  const iconClass = TYPE_ICON_CLASS[item.type] ?? "text-text-secondary";

  return (
    <li>
      <button
        type="button"
        onClick={() => onActivate(item)}
        className={`block w-full px-4 py-3 text-left hover:bg-muted ${
          item.isRead ? "" : "bg-muted/40"
        }`}
      >
        <div className="flex items-start gap-3">
          <Icon
            data-testid="notif-icon"
            aria-hidden
            className={`mt-0.5 size-4 shrink-0 ${iconClass}`}
          />
          <div className="min-w-0 flex-1">
            <p
              className={
                item.isRead
                  ? "text-sm text-text-secondary"
                  : "text-sm font-semibold text-text-primary"
              }
            >
              {item.title}
            </p>
            <p className="mt-0.5 text-sm text-text-secondary">{item.body}</p>
            <p className="mt-1 text-xs text-text-secondary">
              {formatRelativeTime(item.createdAt)}
            </p>
          </div>
          {!item.isRead && (
            <span
              data-testid="unread-dot"
              aria-hidden
              className="mt-1.5 size-2 shrink-0 rounded-full bg-danger"
            />
          )}
        </div>
      </button>
    </li>
  );
}

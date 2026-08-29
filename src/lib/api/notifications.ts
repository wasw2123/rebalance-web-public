/**
 * 알림 API — `lib/api/client`의 api 래퍼 위에 /notifications 엔드포인트를 얇게 감싼다.
 * 모두 Bearer 필요(기본 auth=true). 목록은 커서 기반 페이지네이션.
 */
import { api } from "@/lib/api/client";
import type {
  NotificationItem,
  NotificationListResponse,
  UnreadCountResponse,
} from "@/types/api";

/** 알림 목록 (커서·size 선택). cursor/size가 없으면 쿼리스트링 없이 호출. */
export function listNotifications(
  cursor?: string,
  size?: number,
): Promise<NotificationListResponse> {
  const qs = new URLSearchParams();
  if (cursor) qs.set("cursor", cursor);
  if (size != null) qs.set("size", String(size));
  const query = qs.toString();
  return api.get<NotificationListResponse>(
    query ? `/notifications?${query}` : "/notifications",
  );
}

/** 단건 읽음 처리 (PATCH /notifications/{id}/read → 갱신된 항목 반환). */
export function markNotificationRead(id: number): Promise<NotificationItem> {
  return api.patch<NotificationItem>(`/notifications/${id}/read`);
}

/** 전체 읽음 처리 (POST /notifications/read-all → 204). */
export function markAllNotificationsRead(): Promise<void> {
  return api.post<void>("/notifications/read-all");
}

/** 미읽음 알림 수 (GET /notifications/unread-count). */
export function getUnreadCount(): Promise<UnreadCountResponse> {
  return api.get<UnreadCountResponse>("/notifications/unread-count");
}

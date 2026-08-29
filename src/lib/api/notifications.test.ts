import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/api/client", () => ({
  api: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve(undefined)),
    patch: vi.fn(() => Promise.resolve({})),
    put: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve({})),
  },
}));

import { api } from "@/lib/api/client";
import {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount,
} from "./notifications";

const get = vi.mocked(api.get);
const post = vi.mocked(api.post);
const patch = vi.mocked(api.patch);

beforeEach(() => {
  get.mockClear();
  post.mockClear();
  patch.mockClear();
});

describe("알림 API 함수", () => {
  it("listNotifications() → GET /notifications (파라미터 없음)", () => {
    listNotifications();
    expect(get).toHaveBeenCalledWith("/notifications");
  });

  it("listNotifications(cursor, size) → 쿼리스트링 포함", () => {
    listNotifications("abc", 20);
    expect(get).toHaveBeenCalledWith("/notifications?cursor=abc&size=20");
  });

  it("listNotifications(undefined, size) → size만", () => {
    listNotifications(undefined, 10);
    expect(get).toHaveBeenCalledWith("/notifications?size=10");
  });

  it("markNotificationRead(id) → PATCH /notifications/{id}/read", () => {
    markNotificationRead(7);
    expect(patch).toHaveBeenCalledWith("/notifications/7/read");
  });

  it("markAllNotificationsRead() → POST /notifications/read-all", () => {
    markAllNotificationsRead();
    expect(post).toHaveBeenCalledWith("/notifications/read-all");
  });

  it("getUnreadCount() → GET /notifications/unread-count", () => {
    getUnreadCount();
    expect(get).toHaveBeenCalledWith("/notifications/unread-count");
  });
});

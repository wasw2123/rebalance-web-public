import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

vi.mock("@/lib/api/notifications", () => ({
  listNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  getUnreadCount: vi.fn(),
}));

import * as notificationsApi from "@/lib/api/notifications";
import {
  useNotifications,
  useUnreadCount,
  useMarkAllRead,
} from "./notifications";

const listNotifications = vi.mocked(notificationsApi.listNotifications);
const getUnreadCount = vi.mocked(notificationsApi.getUnreadCount);
const markAllNotificationsRead = vi.mocked(
  notificationsApi.markAllNotificationsRead,
);

function wrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  Wrapper.displayName = "TestQueryWrapper";
  return Wrapper;
}

beforeEach(() => {
  listNotifications.mockReset();
  getUnreadCount.mockReset();
  markAllNotificationsRead.mockReset();
});

describe("useUnreadCount", () => {
  it("미읽음 수를 반환한다", async () => {
    getUnreadCount.mockResolvedValue({ unreadCount: 3 });
    const { result } = renderHook(() => useUnreadCount(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.unreadCount).toBe(3);
  });
});

describe("useNotifications (infinite)", () => {
  it("첫 페이지를 로드하고 hasNext면 다음 페이지가 있다고 본다", async () => {
    listNotifications.mockResolvedValue({
      items: [
        {
          id: 1,
          type: "info",
          title: "t",
          body: "b",
          isRead: false,
          createdAt: "2026-06-10T00:00:00Z",
        },
      ],
      nextCursor: "c2",
      hasNext: true,
    });
    const { result } = renderHook(() => useNotifications(), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.pages[0].items).toHaveLength(1);
    expect(result.current.hasNextPage).toBe(true);
  });

  it("hasNext=false면 다음 페이지가 없다", async () => {
    listNotifications.mockResolvedValue({
      items: [],
      nextCursor: null,
      hasNext: false,
    });
    const { result } = renderHook(() => useNotifications(), {
      wrapper: wrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.hasNextPage).toBe(false);
  });
});

describe("useMarkAllRead", () => {
  it("전체 읽음 API를 호출한다", async () => {
    markAllNotificationsRead.mockResolvedValue(undefined);
    const { result } = renderHook(() => useMarkAllRead(), {
      wrapper: wrapper(),
    });
    await result.current.mutateAsync();
    expect(markAllNotificationsRead).toHaveBeenCalledTimes(1);
  });
});

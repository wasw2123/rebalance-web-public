import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const useUnreadCount = vi.fn();
vi.mock("@/hooks/notifications", () => ({
  useUnreadCount: () => useUnreadCount(),
}));

import { NotificationBell } from "./notification-bell";

beforeEach(() => useUnreadCount.mockReset());

describe("NotificationBell", () => {
  it("알림 페이지로 가는 링크를 렌더한다", () => {
    useUnreadCount.mockReturnValue({ data: { unreadCount: 0 } });
    render(<NotificationBell />);
    expect(screen.getByRole("link", { name: /알림/ })).toHaveAttribute(
      "href",
      "/notifications",
    );
  });

  it("미읽음이 있으면 카운트를 보여준다", () => {
    useUnreadCount.mockReturnValue({ data: { unreadCount: 5 } });
    render(<NotificationBell />);
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("미읽음이 0이면 카운트 뱃지를 숨긴다", () => {
    useUnreadCount.mockReturnValue({ data: { unreadCount: 0 } });
    render(<NotificationBell />);
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("99 초과는 99+로 표시한다", () => {
    useUnreadCount.mockReturnValue({ data: { unreadCount: 150 } });
    render(<NotificationBell />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("데이터가 아직 없으면 카운트 없이 렌더한다", () => {
    useUnreadCount.mockReturnValue({ data: undefined });
    render(<NotificationBell />);
    expect(screen.getByRole("link", { name: /알림/ })).toBeInTheDocument();
  });
});

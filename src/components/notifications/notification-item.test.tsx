import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { NotificationRow } from "./notification-item";
import type { NotificationItem } from "@/types/api";

const ITEM = (over: Partial<NotificationItem> = {}): NotificationItem => ({
  id: 1,
  type: "deviation_alert",
  title: "괴리율 초과",
  body: "삼성전자 비중이 목표를 벗어났습니다.",
  isRead: false,
  createdAt: "2026-06-10T11:00:00Z",
  ...over,
});

function renderRow(item = ITEM()) {
  return render(
    <ul>
      <NotificationRow item={item} onActivate={vi.fn()} />
    </ul>,
  );
}

describe("NotificationRow", () => {
  it("deviation_alert는 주의(warning) 색 아이콘으로 강조한다", () => {
    renderRow(ITEM({ type: "deviation_alert" }));
    expect(screen.getByTestId("notif-icon")).toHaveClass("text-warning");
  });

  it("info 타입은 중립 색 아이콘(주의 색 아님)", () => {
    renderRow(ITEM({ type: "info" }));
    expect(screen.getByTestId("notif-icon")).not.toHaveClass("text-warning");
  });

  it("미읽음이면 점을 표시하고 읽음이면 없앤다", () => {
    const { rerender } = renderRow(ITEM({ isRead: false }));
    expect(screen.getByTestId("unread-dot")).toBeInTheDocument();
    rerender(
      <ul>
        <NotificationRow item={ITEM({ isRead: true })} onActivate={vi.fn()} />
      </ul>,
    );
    expect(screen.queryByTestId("unread-dot")).not.toBeInTheDocument();
  });
});

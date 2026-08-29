import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const useNotifications = vi.fn();
const useMarkRead = vi.fn();
const useMarkAllRead = vi.fn();
const markReadMutate = vi.fn();
const markAllMutate = vi.fn();
const push = vi.fn();
const back = vi.fn();

vi.mock("@/hooks/notifications", () => ({
  useNotifications: () => useNotifications(),
  useMarkRead: () => useMarkRead(),
  useMarkAllRead: () => useMarkAllRead(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, back }),
}));

import { NotificationList } from "./notification-list";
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

function setup({
  pages = [{ items: [ITEM()], nextCursor: null, hasNext: false }],
  hasNextPage = false,
  isLoading = false,
  isError = false,
}: {
  pages?: { items: NotificationItem[]; nextCursor: string | null; hasNext: boolean }[];
  hasNextPage?: boolean;
  isLoading?: boolean;
  isError?: boolean;
} = {}) {
  useNotifications.mockReturnValue({
    data: { pages },
    isLoading,
    isError,
    hasNextPage,
    fetchNextPage: vi.fn(),
    isFetchingNextPage: false,
  });
  useMarkRead.mockReturnValue({ mutate: markReadMutate });
  useMarkAllRead.mockReturnValue({ mutate: markAllMutate });
}

beforeEach(() => {
  useNotifications.mockReset();
  useMarkRead.mockReset();
  useMarkAllRead.mockReset();
  markReadMutate.mockClear();
  markAllMutate.mockClear();
  push.mockClear();
  back.mockClear();
});

describe("NotificationList", () => {
  it("알림 항목을 렌더한다", () => {
    setup();
    render(<NotificationList />);
    expect(screen.getByText("괴리율 초과")).toBeInTheDocument();
    expect(
      screen.getByText("삼성전자 비중이 목표를 벗어났습니다."),
    ).toBeInTheDocument();
  });

  it("비어 있으면 안내를 보여준다", () => {
    setup({ pages: [{ items: [], nextCursor: null, hasNext: false }] });
    render(<NotificationList />);
    expect(screen.getByText(/알림이 없습니다/)).toBeInTheDocument();
  });

  it("로딩 중에는 스켈레톤 플레이스홀더를 보여준다", () => {
    setup({ isLoading: true, pages: [] });
    const { container } = render(<NotificationList />);
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);
  });

  it("전체 읽음 버튼을 누르면 markAllRead를 호출한다", async () => {
    const user = userEvent.setup();
    setup();
    render(<NotificationList />);
    await user.click(screen.getByRole("button", { name: "전체 읽음" }));
    expect(markAllMutate).toHaveBeenCalledTimes(1);
  });

  it("portfolio 딥링크 알림 클릭 시 읽음 처리 후 상세로 이동한다", async () => {
    const user = userEvent.setup();
    setup({
      pages: [
        {
          items: [
            ITEM({ id: 7, deeplinkType: "portfolio", deeplinkId: "p1" }),
          ],
          nextCursor: null,
          hasNext: false,
        },
      ],
    });
    render(<NotificationList />);
    await user.click(screen.getByText("괴리율 초과"));
    expect(markReadMutate).toHaveBeenCalledWith(7);
    expect(push).toHaveBeenCalledWith("/portfolios/p1");
  });

  it("hasNextPage면 더 보기 버튼을 보여준다", () => {
    setup({ hasNextPage: true });
    render(<NotificationList />);
    expect(
      screen.getByRole("button", { name: /더 보기/ }),
    ).toBeInTheDocument();
  });

  it("뒤로 버튼을 누르면 이전 화면으로 돌아간다", async () => {
    const user = userEvent.setup();
    setup();
    render(<NotificationList />);
    await user.click(screen.getByRole("button", { name: "뒤로" }));
    expect(back).toHaveBeenCalledTimes(1);
  });
});

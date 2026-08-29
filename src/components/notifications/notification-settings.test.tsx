import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const useUserConfig = vi.fn();
const useUpdateUserConfig = vi.fn();
const updateMutate = vi.fn();
vi.mock("@/hooks/userConfig", () => ({
  useUserConfig: () => useUserConfig(),
  useUpdateUserConfig: () => useUpdateUserConfig(),
}));

const enableWebPush = vi.fn(() => Promise.resolve({ ok: true as const }));
const disableWebPush = vi.fn(() => Promise.resolve({ ok: true as const }));
vi.mock("@/lib/notifications/push", () => ({
  enableWebPush: () => enableWebPush(),
  disableWebPush: () => disableWebPush(),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    warning: vi.fn(),
    message: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

import { NotificationSettings } from "./notification-settings";

const CONFIG = {
  defaultCurrency: "KRW" as const,
  pushEnabled: false,
  quietHoursStart: "22:00:00",
  quietHoursEnd: "08:00:00",
  theme: "system" as const,
  marketingAgreedAt: null,
};

beforeEach(() => {
  useUserConfig.mockReset();
  useUpdateUserConfig.mockReset().mockReturnValue({ mutate: updateMutate });
  updateMutate.mockClear();
  enableWebPush.mockClear();
  disableWebPush.mockClear();
});

describe("NotificationSettings", () => {
  it("로딩 중에는 스켈레톤 플레이스홀더를 보여준다", () => {
    useUserConfig.mockReturnValue({ isLoading: true });
    const { container } = render(<NotificationSettings />);
    expect(
      container.querySelectorAll('[data-slot="skeleton"]').length,
    ).toBeGreaterThan(0);
  });

  it("알림 목록으로 돌아가는 링크를 보여준다", () => {
    useUserConfig.mockReturnValue({ isLoading: false, data: CONFIG });
    render(<NotificationSettings />);
    expect(screen.getByRole("link", { name: /알림/ })).toHaveAttribute(
      "href",
      "/notifications",
    );
  });

  it("설정 초기값을 표시한다 (푸시 off, Quiet 22:00~08:00)", () => {
    useUserConfig.mockReturnValue({ isLoading: false, data: CONFIG });
    render(<NotificationSettings />);
    const push = screen.getByLabelText(/푸시 알림/) as HTMLInputElement;
    expect(push.checked).toBe(false);
    expect((screen.getByLabelText("시작") as HTMLInputElement).value).toBe(
      "22:00",
    );
    expect((screen.getByLabelText("종료") as HTMLInputElement).value).toBe(
      "08:00",
    );
  });

  it("푸시를 켜면 웹 푸시 활성화 후 서버 플래그를 true로 저장한다", async () => {
    const user = userEvent.setup();
    useUserConfig.mockReturnValue({ isLoading: false, data: CONFIG });
    render(<NotificationSettings />);
    await user.click(screen.getByLabelText(/푸시 알림/));
    expect(enableWebPush).toHaveBeenCalledTimes(1);
    expect(updateMutate).toHaveBeenCalledWith({ pushEnabled: true });
  });

  it("푸시를 끄면 서버 플래그를 false로 저장하고 토큰을 삭제한다", async () => {
    const user = userEvent.setup();
    useUserConfig.mockReturnValue({
      isLoading: false,
      data: { ...CONFIG, pushEnabled: true },
    });
    render(<NotificationSettings />);
    await user.click(screen.getByLabelText(/푸시 알림/));
    expect(updateMutate).toHaveBeenCalledWith({ pushEnabled: false });
    expect(disableWebPush).toHaveBeenCalledTimes(1);
  });

  it("Quiet hours를 저장하면 시작/종료를 전송한다", async () => {
    const user = userEvent.setup();
    useUserConfig.mockReturnValue({ isLoading: false, data: CONFIG });
    render(<NotificationSettings />);
    await user.click(screen.getByRole("button", { name: "방해 금지 시간 저장" }));
    expect(updateMutate).toHaveBeenCalledWith({
      quietHoursStart: "22:00",
      quietHoursEnd: "08:00",
    });
  });
});

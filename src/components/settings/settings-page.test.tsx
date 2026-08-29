import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

let currentUser: unknown = null;
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: currentUser }),
}));

const useUserConfig = vi.fn();
vi.mock("@/hooks/userConfig", () => ({
  useUserConfig: () => useUserConfig(),
}));

// 섹션은 각자 단위 테스트가 있으므로 조립 테스트에선 스텁한다.
vi.mock("./profile-section", () => ({
  ProfileSection: () => <div>프로필_섹션</div>,
}));
vi.mock("./preferences-section", () => ({
  PreferencesSection: () => <div>환경설정_섹션</div>,
}));
vi.mock("./account-section", () => ({
  AccountSection: () => <div>계정_섹션</div>,
}));

import { SettingsPage } from "./settings-page";

const USER = {
  id: "1",
  email: "me@example.com",
  displayName: "홍길동",
  authProvider: "local" as const,
  isVerified: true,
  createdAt: "2026-01-01T00:00:00Z",
};
const CONFIG = {
  defaultCurrency: "KRW" as const,
  pushEnabled: false,
  quietHoursStart: null,
  quietHoursEnd: null,
  theme: "system" as const,
  marketingAgreedAt: null,
};

beforeEach(() => {
  currentUser = null;
  useUserConfig.mockReset();
});

describe("SettingsPage", () => {
  it("사용자/설정 로딩 중에는 안내를 보여준다", () => {
    useUserConfig.mockReturnValue({ isLoading: true });
    render(<SettingsPage />);
    expect(screen.getByText(/불러오는 중/)).toBeInTheDocument();
  });

  it("세 섹션과 알림 설정 링크를 렌더한다", () => {
    currentUser = USER;
    useUserConfig.mockReturnValue({ isLoading: false, data: CONFIG });
    render(<SettingsPage />);
    expect(screen.getByText("프로필_섹션")).toBeInTheDocument();
    expect(screen.getByText("환경설정_섹션")).toBeInTheDocument();
    expect(screen.getByText("계정_섹션")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /알림 설정/ })).toHaveAttribute(
      "href",
      "/settings/notifications",
    );
  });
});

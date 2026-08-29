import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const updateMutate = vi.fn();
vi.mock("@/hooks/userConfig", () => ({
  useUpdateUserConfig: () => ({ mutate: updateMutate }),
}));

const setTheme = vi.fn();
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "system", setTheme }),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    message: vi.fn(),
  }),
}));

import { PreferencesSection } from "./preferences-section";
import type { UserConfigResponse } from "@/types/api";

const CONFIG: UserConfigResponse = {
  defaultCurrency: "KRW",
  pushEnabled: false,
  quietHoursStart: null,
  quietHoursEnd: null,
  theme: "system",
  marketingAgreedAt: null,
};

beforeEach(() => {
  updateMutate.mockClear();
  setTheme.mockClear();
});

describe("PreferencesSection", () => {
  it("초기값을 표시한다 (통화 KRW, 마케팅 미동의)", () => {
    render(<PreferencesSection config={CONFIG} />);
    expect((screen.getByLabelText("기본 통화") as HTMLSelectElement).value).toBe(
      "KRW",
    );
    expect(
      (screen.getByLabelText("마케팅 수신 동의") as HTMLInputElement).checked,
    ).toBe(false);
  });

  it("marketingAgreedAt가 있으면 마케팅 동의를 체크 상태로 표시한다", () => {
    render(
      <PreferencesSection
        config={{ ...CONFIG, marketingAgreedAt: "2026-01-01T00:00:00Z" }}
      />,
    );
    expect(
      (screen.getByLabelText("마케팅 수신 동의") as HTMLInputElement).checked,
    ).toBe(true);
  });

  it("통화를 바꾸면 updateUserConfig를 호출한다", async () => {
    const user = userEvent.setup();
    render(<PreferencesSection config={CONFIG} />);
    await user.selectOptions(screen.getByLabelText("기본 통화"), "USD");
    expect(updateMutate).toHaveBeenCalledWith(
      { defaultCurrency: "USD" },
      expect.anything(),
    );
  });

  it("테마를 바꾸면 setTheme와 서버 영속을 함께 호출한다", async () => {
    const user = userEvent.setup();
    render(<PreferencesSection config={CONFIG} />);
    await user.selectOptions(screen.getByLabelText("테마"), "dark");
    expect(setTheme).toHaveBeenCalledWith("dark");
    expect(updateMutate).toHaveBeenCalledWith(
      { theme: "dark" },
      expect.anything(),
    );
  });

  it("마케팅 동의를 켜면 updateUserConfig를 호출한다", async () => {
    const user = userEvent.setup();
    render(<PreferencesSection config={CONFIG} />);
    await user.click(screen.getByLabelText("마케팅 수신 동의"));
    expect(updateMutate).toHaveBeenCalledWith(
      { agreedMarketing: true },
      expect.anything(),
    );
  });
});

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";

import { SocialButtons } from "./social-buttons";
import { getProviderToken } from "@/lib/auth/social";
import { socialLogin } from "@/lib/api/auth";

// 모듈 모킹
const mockReplace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

// react-oauth/google 모킹
const mockLoginGoogle = vi.fn();
vi.mock("@react-oauth/google", () => ({
  GoogleOAuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useGoogleLogin: (options?: { onSuccess?: (res: { code: string }) => void }) => {
    mockLoginGoogle.mockImplementation(() => {
      // onSuccess 콜백을 강제로 호출 (옵션에 onSuccess가 있을 경우)
      if (options && typeof options.onSuccess === "function") {
        options.onSuccess({ code: "mock-google-code" });
      }
    });
    return mockLoginGoogle;
  },
}));

vi.mock("@/lib/auth/social", () => ({
  getProviderToken: vi.fn(),
}));

vi.mock("@/lib/api/auth", () => ({
  socialLogin: vi.fn(),
}));

const storeLogin = vi.fn(() => Promise.resolve());
let mockUser: { isVerified: boolean } | null = { isVerified: true };
vi.mock("@/stores/authStore", () => ({
  useAuthStore: Object.assign(
    (selector: (s: unknown) => unknown) => selector({ login: storeLogin }),
    { getState: () => ({ user: mockUser }) }
  ),
}));

describe("SocialButtons", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUser = { isVerified: true };
    // 환경변수 세팅
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID = "mock-client-id";
  });

  it("Google 버튼 클릭 시 useGoogleLogin 함수 호출 및 Auth Code 전달", async () => {
    const user = userEvent.setup();
    vi.mocked(socialLogin).mockResolvedValue({
      accessToken: "access",
      refreshToken: "refresh",
      tokenType: "Bearer",
      expiresIn: 3600,
    });

    mockUser = { isVerified: false };

    render(<SocialButtons />);
    
    const googleBtn = screen.getByRole("button", { name: /Google로 계속하기/i });
    await user.click(googleBtn);

    expect(mockLoginGoogle).toHaveBeenCalled();

    await waitFor(() => {
      expect(socialLogin).toHaveBeenCalledWith({
        provider: "google",
        code: "mock-google-code",
        agreedTerms: true,
        agreedPrivacy: true,
        agreedMarketing: false,
      });
      expect(storeLogin).toHaveBeenCalled();
      expect(mockReplace).toHaveBeenCalledWith("/verify-email");
    });
  });

  it("Kakao 클릭 시 토큰 획득 → socialLogin(동의 포함) → authStore.login → 이동", async () => {
    const user = userEvent.setup();
    vi.mocked(getProviderToken).mockResolvedValue("kakao-access-token");
    vi.mocked(socialLogin).mockResolvedValue({
      accessToken: "access",
      refreshToken: "refresh",
      tokenType: "Bearer",
      expiresIn: 3600,
    });

    mockUser = { isVerified: false };

    render(<SocialButtons />);
    
    const kakaoBtn = screen.getByRole("button", { name: /카카오 로그인/i });
    await user.click(kakaoBtn);

    expect(getProviderToken).toHaveBeenCalledWith("kakao");
    
    await waitFor(() => {
      expect(socialLogin).toHaveBeenCalledWith({
        provider: "kakao",
        idToken: "kakao-access-token",
        agreedTerms: true,
        agreedPrivacy: true,
        agreedMarketing: false,
      });
      expect(storeLogin).toHaveBeenCalled();
      expect(mockReplace).toHaveBeenCalledWith("/verify-email");
    });
  });

  it("에러 발생 시 에러 메시지 표시하고 진행 중 상태 해제", async () => {
    const user = userEvent.setup();
    vi.mocked(getProviderToken).mockRejectedValue(new Error("로그인 취소"));

    render(<SocialButtons />);
    const kakaoBtn = screen.getByRole("button", { name: /카카오 로그인/i });
    
    await user.click(kakaoBtn);

    expect(await screen.findByRole("alert")).toHaveTextContent("로그인 취소");
    expect(kakaoBtn).not.toBeDisabled();
  });
});

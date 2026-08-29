import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

const apiRegister = vi.fn();
vi.mock("@/lib/api/auth", () => ({
  register: (...a: unknown[]) => apiRegister(...a),
}));

const storeLogin = vi.fn(() => Promise.resolve());
vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "test-client-id");
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ login: storeLogin }),
}));

import { RegisterForm } from "./register-form";

const TOKENS = {
  accessToken: "a",
  refreshToken: null,
  tokenType: "Bearer",
  expiresIn: 900,
};

async function fillBase(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("이메일"), "user@example.com");
  await user.type(screen.getByLabelText("비밀번호"), "abcd1234");
  await user.type(screen.getByLabelText("비밀번호 확인"), "abcd1234");
}

beforeEach(() => {
  replace.mockClear();
  apiRegister.mockReset();
  storeLogin.mockClear();
});

describe("RegisterForm", () => {
  it("필수 동의를 체크하지 않으면 register를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await fillBase(user);
    await user.click(screen.getByRole("button", { name: "회원가입" }));
    expect(apiRegister).not.toHaveBeenCalled();
  });

  it("정책 미달 비밀번호면 register를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.type(screen.getByLabelText("비밀번호"), "abcdefgh"); // 1종류
    await user.click(screen.getByLabelText(/이용약관/));
    await user.click(screen.getByLabelText(/개인정보/));
    await user.click(screen.getByRole("button", { name: "회원가입" }));
    expect(apiRegister).not.toHaveBeenCalled();
  });

  it("정상 입력 시 register → authStore.login → /verify-email 이동", async () => {
    apiRegister.mockResolvedValue(TOKENS);
    const user = userEvent.setup();
    render(<RegisterForm />);
    await fillBase(user);
    await user.click(screen.getByLabelText(/이용약관/));
    await user.click(screen.getByLabelText(/개인정보/));
    await user.click(screen.getByRole("button", { name: "회원가입" }));

    expect(apiRegister).toHaveBeenCalledTimes(1);
    const body = apiRegister.mock.calls[0][0] as Record<string, unknown>;
    expect(body.email).toBe("user@example.com");
    expect(body.password).toBe("abcd1234");
    expect(body.agreedTerms).toBe(true);
    expect(body.agreedPrivacy).toBe(true);
    expect(storeLogin).toHaveBeenCalledWith(TOKENS);
    expect(replace).toHaveBeenCalledWith("/verify-email");
  });

  it("비밀번호 확인 불일치 시 register를 호출하지 않는다", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(screen.getByLabelText("이메일"), "user@example.com");
    await user.click(screen.getByLabelText(/이용약관/));
    await user.click(screen.getByLabelText(/개인정보/));
    await user.type(screen.getByLabelText("비밀번호"), "abcd1234");
    await user.type(screen.getByLabelText("비밀번호 확인"), "abcd9999");
    await user.click(screen.getByRole("button", { name: "회원가입" }));
    expect(apiRegister).not.toHaveBeenCalled();
  });

  it("약관·개인정보 '보기' 링크를 제공한다", () => {
    render(<RegisterForm />);
    const hrefs = screen
      .getAllByRole("link", { name: "보기" })
      .map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/legal/terms");
    expect(hrefs).toContain("/legal/privacy");
  });

  it("소셜 로그인 섹션(Kakao 버튼 + 동의 고지)을 제공한다", () => {
    // Google은 GIS 공식 버튼을 런타임에 렌더(ux_mode:"popup")하므로 jsdom에선 보이지
    // 않는다. 소셜 섹션 렌더는 Kakao 버튼과 동의 고지로 확인한다.
    render(<RegisterForm />);
    expect(screen.getByRole("button", { name: /카카오/ })).toBeInTheDocument();
    expect(screen.getByText(/소셜 로그인 시 이용약관/)).toBeInTheDocument();
  });

  it("'전체 동의' 체크 시 필수·선택 동의가 모두 체크되어 가입이 진행된다", async () => {
    apiRegister.mockResolvedValue(TOKENS);
    const user = userEvent.setup();
    render(<RegisterForm />);
    await fillBase(user);
    await user.click(screen.getByLabelText("전체 동의"));
    await user.click(screen.getByRole("button", { name: "회원가입" }));

    expect(apiRegister).toHaveBeenCalledTimes(1);
    const body = apiRegister.mock.calls[0][0] as Record<string, unknown>;
    expect(body.agreedTerms).toBe(true);
    expect(body.agreedPrivacy).toBe(true);
    expect(body.agreedMarketing).toBe(true);
  });
});

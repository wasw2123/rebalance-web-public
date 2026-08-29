import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), prefetch: vi.fn() }),
}));

const storeLogout = vi.fn(() => Promise.resolve());
vi.mock("@/stores/authStore", () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ logout: storeLogout }),
}));

import { LogoutButton } from "./logout-button";

beforeEach(() => {
  replace.mockClear();
  storeLogout.mockClear();
});

describe("LogoutButton", () => {
  it("클릭 시 logout 후 /login으로 이동한다", async () => {
    const user = userEvent.setup();
    render(<LogoutButton />);
    await user.click(screen.getByRole("button", { name: "로그아웃" }));
    expect(storeLogout).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/login");
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import Error from "./error";

describe("전역 에러 경계 (error.tsx)", () => {
  it("안내 문구와 다시 시도 버튼을 보여준다", () => {
    render(<Error error={new globalThis.Error("boom")} unstable_retry={vi.fn()} />);
    expect(screen.getByText("문제가 발생했습니다")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "다시 시도" })).toBeInTheDocument();
  });

  it("다시 시도 클릭 시 unstable_retry(재요청)를 호출한다", async () => {
    const retry = vi.fn();
    render(<Error error={new globalThis.Error("boom")} unstable_retry={retry} />);
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

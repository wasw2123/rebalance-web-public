import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mutate = vi.fn();
vi.mock("@/hooks/portfolios", () => ({
  useUpdatePortfolio: () => ({ mutate }),
}));

import { PortfolioNameEditor } from "./portfolio-name-editor";

beforeEach(() => mutate.mockClear());

describe("PortfolioNameEditor", () => {
  it("평소엔 이름을 제목으로 보여준다", () => {
    render(<PortfolioNameEditor portfolioId="p1" name="해외" />);
    expect(screen.getByRole("heading", { name: "해외" })).toBeInTheDocument();
  });

  it("연필 버튼을 누르면 편집 입력이 나타난다", async () => {
    const user = userEvent.setup();
    render(<PortfolioNameEditor portfolioId="p1" name="해외" />);
    await user.click(screen.getByRole("button", { name: "이름 수정" }));
    expect(screen.getByLabelText("포트폴리오 이름")).toHaveValue("해외");
  });

  it("이름을 바꾸고 확인하면 저장한다", async () => {
    const user = userEvent.setup();
    render(<PortfolioNameEditor portfolioId="p1" name="해외" />);
    await user.click(screen.getByRole("button", { name: "이름 수정" }));
    const input = screen.getByLabelText("포트폴리오 이름");
    await user.clear(input);
    await user.type(input, "국내");
    await user.click(screen.getByRole("button", { name: "이름 저장" }));
    expect(mutate).toHaveBeenCalledWith({ name: "국내" });
  });

  it("취소하면 저장하지 않고 제목으로 돌아간다", async () => {
    const user = userEvent.setup();
    render(<PortfolioNameEditor portfolioId="p1" name="해외" />);
    await user.click(screen.getByRole("button", { name: "이름 수정" }));
    await user.type(screen.getByLabelText("포트폴리오 이름"), "수정중");
    await user.click(screen.getByRole("button", { name: "이름 수정 취소" }));
    expect(mutate).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "해외" })).toBeInTheDocument();
  });

  it("값이 그대로면 저장하지 않는다", async () => {
    const user = userEvent.setup();
    render(<PortfolioNameEditor portfolioId="p1" name="해외" />);
    await user.click(screen.getByRole("button", { name: "이름 수정" }));
    await user.click(screen.getByRole("button", { name: "이름 저장" }));
    expect(mutate).not.toHaveBeenCalled();
  });
});

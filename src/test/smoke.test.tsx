import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "@/components/ui/button";

/**
 * 인프라 스모크 테스트 — 러너 자체가 동작하는지 확인.
 * 이 한 케이스가 통과하면 다음이 모두 정상이라는 의미:
 *  - `@/` 별칭 해석 (vite-tsconfig-paths)
 *  - JSX/React 렌더 (@vitejs/plugin-react)
 *  - jsdom DOM 환경
 *  - jest-dom 매처(toBeInTheDocument)
 */
describe("test infra", () => {
  it("renders a shadcn Button via @/ alias in jsdom", () => {
    render(<Button>확인</Button>);
    expect(screen.getByRole("button", { name: "확인" })).toBeInTheDocument();
  });
});

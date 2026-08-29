import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { LegalDocumentView } from "./legal-document-view";
import type { LegalDocument } from "@/content/legal";

const DOC: LegalDocument = {
  slug: "x",
  title: "테스트 약관",
  version: "1.2.3",
  effectiveDate: "2026-01-01",
  isTemplate: true,
  sections: [{ heading: "제1조 (목적)", paragraphs: ["본문 문단입니다."] }],
};

describe("LegalDocumentView", () => {
  it("제목·버전·섹션·본문을 렌더한다", () => {
    render(<LegalDocumentView document={DOC} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "테스트 약관" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1\.2\.3/)).toBeInTheDocument();
    expect(screen.getByText("제1조 (목적)")).toBeInTheDocument();
    expect(screen.getByText("본문 문단입니다.")).toBeInTheDocument();
  });

  it("isTemplate면 샘플 안내 배너를 보여준다", () => {
    render(<LegalDocumentView document={DOC} />);
    expect(screen.getByText(/샘플/)).toBeInTheDocument();
  });

  it("isTemplate가 아니면 안내 배너가 없다", () => {
    render(<LegalDocumentView document={{ ...DOC, isTemplate: false }} />);
    expect(screen.queryByText(/샘플/)).not.toBeInTheDocument();
  });
});

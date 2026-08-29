import { describe, it, expect } from "vitest";
import { getLegalDocument, LEGAL_SLUGS } from "@/content/legal";

describe("legal 문서 레지스트리", () => {
  it("slug로 이용약관/개인정보 문서를 조회한다", () => {
    expect(getLegalDocument("terms")?.title).toContain("이용약관");
    expect(getLegalDocument("privacy")?.title).toContain("개인정보");
  });

  it("알 수 없는 slug는 undefined를 반환한다", () => {
    expect(getLegalDocument("unknown")).toBeUndefined();
  });

  it("모든 문서는 버전·시행일·섹션을 갖는다", () => {
    expect(LEGAL_SLUGS.length).toBeGreaterThan(0);
    for (const slug of LEGAL_SLUGS) {
      const doc = getLegalDocument(slug);
      expect(doc).toBeDefined();
      expect(doc!.version).toBeTruthy();
      expect(doc!.effectiveDate).toBeTruthy();
      expect(doc!.sections.length).toBeGreaterThan(0);
    }
  });
});

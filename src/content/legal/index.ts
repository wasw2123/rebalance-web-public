/**
 * 법적 문서 레지스트리 — 약관/개인정보 등을 한 곳에서 관리한다.
 * 새 문서는 모듈을 만들어 LEGAL_DOCUMENTS에 등록하면 /legal/<slug>에서 자동으로 읽힌다.
 */
import type { LegalDocument } from "./types";
import { terms } from "./terms";
import { privacy } from "./privacy";

export type { LegalDocument, LegalSection } from "./types";

const LEGAL_DOCUMENTS: Record<string, LegalDocument> = {
  [terms.slug]: terms,
  [privacy.slug]: privacy,
};

/** 등록된 모든 문서 slug */
export const LEGAL_SLUGS = Object.keys(LEGAL_DOCUMENTS);

/** slug로 문서를 조회한다. 없으면 undefined. */
export function getLegalDocument(slug: string): LegalDocument | undefined {
  return LEGAL_DOCUMENTS[slug];
}

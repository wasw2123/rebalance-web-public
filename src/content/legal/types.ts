/** 법적 문서(약관·개인정보 처리방침)의 구조. 프론트에서 버전과 함께 관리한다. */
export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface LegalDocument {
  /** URL slug (예: "terms", "privacy") */
  slug: string;
  title: string;
  /** 문서 버전 (개정 시 올린다) */
  version: string;
  /** 시행일 (YYYY-MM-DD) */
  effectiveDate: string;
  /** 법률 검토 전 샘플이면 true → 리더에 안내 배너 표시 */
  isTemplate?: boolean;
  sections: LegalSection[];
}

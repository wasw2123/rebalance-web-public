import type { LegalDocument } from "@/content/legal";

/** 법적 문서 리더 — 레지스트리의 LegalDocument를 읽기 좋게 렌더한다(의존성 없음). */
export function LegalDocumentView({ document: doc }: { document: LegalDocument }) {
  return (
    <article className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">{doc.title}</h1>
        <p className="text-xs text-muted-foreground">
          버전 {doc.version} · 시행일 {doc.effectiveDate}
        </p>
      </header>

      {doc.isTemplate && (
        <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
          ※ 본 문서는 샘플 템플릿입니다. 서비스 출시 전 법률 검토를 거친 정식
          문서로 교체해야 합니다.
        </p>
      )}

      {doc.sections.map((section, i) => (
        <section key={i} className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">
            {section.heading}
          </h2>
          {section.paragraphs.map((p, j) => (
            <p key={j} className="text-sm leading-relaxed text-muted-foreground">
              {p}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { getLegalDocument, LEGAL_SLUGS } from "@/content/legal";
import { LegalDocumentView } from "@/components/legal/legal-document-view";

/** 등록된 문서들을 정적 생성한다(/legal/terms, /legal/privacy …). */
export function generateStaticParams() {
  return LEGAL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = getLegalDocument(slug);
  return { title: doc ? `${doc.title} | omgmm` : "문서를 찾을 수 없습니다" };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getLegalDocument(slug);
  if (!doc) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <LegalDocumentView document={doc} />
    </main>
  );
}

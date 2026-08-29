import { PortfolioDetail } from "@/components/portfolio/portfolio-detail";

/**
 * 포트폴리오 상세 — 보호 라우트.
 * Next 16: 동적 세그먼트 params는 Promise이므로 await로 푼다.
 */
export default async function PortfolioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PortfolioDetail id={id} />;
}

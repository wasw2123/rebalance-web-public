import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/**
 * 404 페이지 — 존재하지 않는 경로 접근 시 표시(Next 기본 화면 대체).
 * 루트 레이아웃 안에서 렌더되므로 본문만 중앙 정렬한다.
 */
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <h1 className="text-lg font-medium text-text-primary">
        페이지를 찾을 수 없습니다
      </h1>
      <p className="text-sm text-text-secondary">
        요청하신 페이지가 없거나 이동되었습니다.
      </p>
      <Link href="/" className={buttonVariants({ className: "mt-2" })}>
        홈으로
      </Link>
    </main>
  );
}

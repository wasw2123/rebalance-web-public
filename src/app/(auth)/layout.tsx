import Link from "next/link";
import { PieChart } from "lucide-react";

/**
 * 인증 화면 공통 레이아웃 — 로그인/회원가입/이메일 인증/비밀번호 재설정 등을
 * 화면 중앙에 배치하는 셸. 라우트 보호는 proxy.ts(쿠키 플래그)가 담당한다.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#09090b]">
      {/* 헤더 (상단바) */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#09090b]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg tracking-tight text-[#fafafa] hover:text-white transition-colors">
            <PieChart className="w-5 h-5" />
            <span>omgmm</span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        {children}
      </main>
    </div>
  );
}

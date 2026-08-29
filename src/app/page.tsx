import Link from "next/link";
import { ArrowUpRight, Activity, PieChart, Lock, BellRing } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-[#09090b] text-[#fafafa] font-sans selection:bg-[#fafafa] selection:text-[#09090b]">
      {/* Background Effects */}
      <div className="fixed inset-0 z-0 pointer-events-none flex justify-center overflow-hidden">
        <div className="absolute top-[-20%] w-[1000px] h-[600px] bg-blue-500/10 blur-[120px] rounded-[100%]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>
      {/* Navigation */}
      <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-[#09090b]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg tracking-tight text-[#fafafa] hover:text-white transition-colors">
            <PieChart className="w-5 h-5" />
            <span>omgmm</span>
          </Link>
          <nav className="flex items-center gap-6">
            <Link href="/login" className="text-sm font-medium bg-white text-black px-4 py-2 rounded-full hover:bg-zinc-200 transition-all">
              시작하기
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center w-full">
        {/* Hero Section */}
        <section className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-8 pt-32 pb-24 md:pt-48 md:pb-32 flex flex-col items-center text-center">
          <h1 className="text-5xl md:text-7xl lg:text-[6rem] font-bold tracking-tighter text-white leading-[1.15] max-w-5xl break-keep">
            투자의 중심을 잡다.
            <br />
            <span className="text-zinc-500">정확하고 이성적인 리밸런싱.</span>
          </h1>
          
          <p className="mt-8 max-w-2xl text-lg md:text-xl text-zinc-400 leading-relaxed font-light tracking-tight break-keep">
            감정에 휘둘리는 매매는 이제 그만. 목표 비중만 설정하면, 시장 변동에 따라 정확히 무엇을 얼마나 사고팔아야 할지 계산합니다.
          </p>
          
          <div className="mt-12 flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link href="/login" className="group inline-flex h-14 items-center justify-center rounded-full bg-white px-8 text-sm font-semibold text-black transition-all hover:scale-[1.02] active:scale-[0.98]">
              무료로 포트폴리오 만들기
              <ArrowUpRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </section>

        {/* Bento Box Features Section */}
        <section className="w-full max-w-7xl mx-auto px-6 lg:px-8 py-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Bento Item 1 */}
            <div className="md:col-span-2 relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-[#111113] p-8 md:p-12 transition-colors hover:bg-zinc-900/80">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <PieChart className="w-48 h-48" />
              </div>
              <div className="relative z-10 flex flex-col h-full justify-between gap-12">
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold tracking-tight">목표 비중 모니터링</h3>
                  <p className="text-zinc-400 max-w-md leading-relaxed">
                    한국 주식, 미국 주식을 각각 분리하여 관리하세요. 설정한 목표 비중과 현재 자산의 괴리율을 실시간으로 추적합니다.
                  </p>
                </div>
                <div className="rounded-2xl border border-zinc-800 bg-[#09090b] p-6 max-w-sm">
                  <div className="flex justify-between items-end mb-4">
                    <div className="text-sm font-medium text-zinc-500">주식 비중 (목표 80%)</div>
                    <div className="text-xl font-mono text-white">85.2%</div>
                  </div>
                  <div className="w-full bg-zinc-800/50 rounded-full h-2">
                    <div className="bg-white h-2 rounded-full" style={{ width: "85.2%" }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bento Item 2 */}
            <div className="md:col-span-1 relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-[#111113] p-8 md:p-12 transition-colors hover:bg-zinc-900/80">
              <div className="flex flex-col h-full justify-between gap-12">
                <div className="space-y-4">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#09090b] border border-zinc-800">
                    <Activity className="w-5 h-5 text-zinc-300" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">액션 가이드</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    &quot;애플 12주 매수, 테슬라 3주 매도&quot;와 같이 직관적이고 정확한 행동 지침을 제공합니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Bento Item 3 */}
            <div className="md:col-span-1 relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-[#111113] p-8 md:p-12 transition-colors hover:bg-zinc-900/80">
              <div className="flex flex-col h-full justify-between gap-12">
                <div className="space-y-4">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#09090b] border border-zinc-800">
                    <Lock className="w-5 h-5 text-zinc-300" />
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight">강력한 프라이버시</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    불필요한 증권사 연결 없이, 최소한의 입력만으로 안전하게 자산을 관리합니다.
                  </p>
                </div>
              </div>
            </div>

            {/* Bento Item 4 */}
            <div className="md:col-span-2 relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-[#111113] p-8 md:p-12 transition-colors hover:bg-zinc-900/80">
              <div className="flex flex-col md:flex-row h-full items-center justify-between gap-8">
                <div className="space-y-4 max-w-md">
                  <h3 className="text-2xl font-bold tracking-tight">푸시 알림 기반 리밸런싱</h3>
                  <p className="text-zinc-400 leading-relaxed">
                    매일 확인할 필요가 없습니다. 괴리율이 임계치를 초과할 때만 알림을 보내, 적절한 타이밍에 대응하게 돕습니다.
                  </p>
                </div>
                <div className="w-full md:w-auto p-5 rounded-2xl bg-[#09090b] border border-zinc-800 flex items-center gap-4">
                  <div className="bg-red-500/10 p-3 rounded-xl border border-red-500/20">
                    <BellRing className="w-5 h-5 text-red-500" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-zinc-500 mb-1">omgmm 알림</div>
                    <div className="text-sm text-white font-medium">목표 비중 5% 초과 이탈 발생</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-white/5 bg-[#09090b] py-12">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 font-semibold text-lg text-white">
            <PieChart className="w-5 h-5" />
            <span>omgmm</span>
          </div>
          <div className="flex gap-6 text-sm font-medium text-zinc-500">
            <Link href="/legal/terms" target="_blank" className="hover:text-zinc-300 transition-colors">이용약관</Link>
            <Link href="/legal/privacy" target="_blank" className="hover:text-zinc-300 transition-colors">개인정보처리방침</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

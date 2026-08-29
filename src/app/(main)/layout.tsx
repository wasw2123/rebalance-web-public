"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Settings, PieChart } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { LogoutButton } from "@/components/auth/logout-button";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { PushForegroundListener } from "@/components/notifications/push-foreground-listener";

/**
 * 보호 영역 레이아웃 — 클라이언트 라우트 가드.
 *
 * middleware(쿠키 플래그)가 1차 리다이렉트를 처리하지만, 쿠키가 남아있어도
 * 실제 토큰이 무효일 수 있으므로 hydrate 완료 후 미인증이면 /login으로 보낸다.
 * hydrate 전에는 로딩만 보여 깜빡임을 방지한다.
 */
export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace("/login");
    }
  }, [hydrated, isAuthenticated, router]);

  if (!hydrated) {
    return (
      <div className="flex flex-1 items-center justify-center text-text-secondary">
        불러오는 중…
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // 리다이렉트 진행 중
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <PushForegroundListener />
      <header className="relative sticky top-0 z-50 grid grid-cols-3 items-center border-b border-border bg-background/80 px-4 py-3 backdrop-blur-md">
        <div id="header-full-portal" className="pointer-events-none absolute inset-0 flex items-center" />
        <div className="flex items-center justify-start gap-1">
          <div id="header-left-portal" />
          <Link
            href="/portfolios"
            className="flex items-center gap-2 font-semibold text-lg tracking-tight text-text-primary hover:text-text-primary/80"
          >
            <PieChart className="w-5 h-5" />
            <span>omgmm</span>
          </Link>
        </div>
        <div id="header-center-portal" className="flex justify-center" />
        <div className="flex items-center justify-end gap-1">
          <NotificationBell />
          <Link
            href="/settings"
            aria-label="설정"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-text-secondary hover:bg-muted hover:text-text-primary"
          >
            <Settings className="size-5" />
          </Link>
          <LogoutButton />
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useAuthStore } from "@/stores/authStore";
import { initCrossTabSync } from "@/lib/auth/token";
import { clearQueryCacheOnLogout } from "@/lib/auth/queryCache";
import { Toaster } from "@/components/ui/sonner";

/**
 * 전역 클라이언트 Provider.
 * - QueryClient를 useState로 1회 생성.
 * - 마운트 시 authStore.hydrate()로 localStorage 토큰 → 세션 복원.
 * - ThemeProvider(next-themes)로 light/dark/system 전환. globals.css가 .dark
 *   클래스 전략이라 attribute="class". 서버 영속(theme)은 설정 페이지에서 동기화.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );

  const hydrate = useAuthStore((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // 다른 탭에서 로그아웃하면 이 탭도 동기화
  useEffect(() => initCrossTabSync(), []);

  // 로그아웃(계정 전환) 시 이전 사용자의 query 캐시 제거 — 잔재 노출 방지
  useEffect(() => clearQueryCacheOnLogout(queryClient), [queryClient]);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

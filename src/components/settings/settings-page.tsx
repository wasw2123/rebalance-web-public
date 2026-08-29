"use client";

import Link from "next/link";
import { Bell, ChevronRight } from "lucide-react";

import { useUserConfig } from "@/hooks/userConfig";
import { useAuthStore } from "@/stores/authStore";
import { Card, CardContent } from "@/components/ui/card";
import { ProfileSection } from "./profile-section";
import { PreferencesSection } from "./preferences-section";
import { AccountSection } from "./account-section";

/**
 * 마이페이지(/settings) — 프로필·환경설정·계정 섹션을 조립한다.
 * 프로필은 전역 authStore.user, 환경설정은 서버 설정(useUserConfig)에서 가져온다.
 * 알림 설정은 별도 페이지(/settings/notifications)로 링크한다.
 */
export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const { data: config, isLoading } = useUserConfig();

  if (!user || isLoading || !config) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
        <p className="text-sm text-text-secondary">불러오는 중…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <Link
          href="/portfolios"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← 포트폴리오
        </Link>
        <h1 className="mt-3 text-xl font-bold text-text-primary">설정</h1>
      </div>

      <ProfileSection user={user} />
      <PreferencesSection config={config} />

      <Card>
        <CardContent className="p-0">
          <Link
            href="/settings/notifications"
            className="flex items-center justify-between gap-3 px-6 py-4 hover:bg-muted"
          >
            <span className="flex items-center gap-3">
              <Bell className="size-4 text-text-secondary" aria-hidden />
              <span>
                <span className="block text-sm font-medium text-text-primary">
                  알림 설정
                </span>
                <span className="block text-xs text-text-secondary">
                  푸시 알림과 방해 금지 시간을 관리합니다.
                </span>
              </span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-text-secondary"
              aria-hidden
            />
          </Link>
        </CardContent>
      </Card>

      <AccountSection authProvider={user.authProvider} />
    </main>
  );
}

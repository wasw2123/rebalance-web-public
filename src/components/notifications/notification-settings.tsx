"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { useUserConfig, useUpdateUserConfig } from "@/hooks/userConfig";
import { enableWebPush, disableWebPush } from "@/lib/notifications/push";
import { toTimeInput } from "@/lib/format";
import type { UserConfigResponse } from "@/types/api";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * 알림 설정 — 푸시 on/off와 방해 금지(Quiet hours) 시간.
 * 푸시를 켜면 웹 푸시(브라우저 권한+토큰 등록)를 활성화하고 서버 플래그를 저장한다.
 * 권한 거부·미지원이면 안내 토스트를 띄우되 서버 플래그는 그대로 반영한다(다른 기기 수신).
 */
export function NotificationSettings() {
  const { data, isLoading } = useUserConfig();

  if (isLoading || !data) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-10" />
            </div>
            <Skeleton className="h-4 w-40" />
            <div className="flex gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <SettingsForm config={data} />;
}

function SettingsForm({ config }: { config: UserConfigResponse }) {
  const update = useUpdateUserConfig();
  const [push, setPush] = useState(config.pushEnabled);
  const [start, setStart] = useState(toTimeInput(config.quietHoursStart));
  const [end, setEnd] = useState(toTimeInput(config.quietHoursEnd));

  const togglePush = async (next: boolean) => {
    setPush(next);
    if (next) {
      const res = await enableWebPush();
      update.mutate({ pushEnabled: true });
      if (!res.ok) toast.message(res.message);
    } else {
      update.mutate({ pushEnabled: false });
      await disableWebPush();
    }
  };

  const saveQuietHours = () => {
    update.mutate({
      quietHoursStart: start || null,
      quietHoursEnd: end || null,
    });
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <Link
        href="/notifications"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← 알림
      </Link>
      <h1 className="mt-3 text-xl font-bold text-text-primary">알림 설정</h1>

      <Card className="mt-4">
        <CardContent className="space-y-6 pt-6">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-medium text-text-primary">
                푸시 알림
              </span>
              <span className="block text-xs text-text-secondary">
                괴리율 초과 등 중요한 변화를 브라우저 알림으로 받습니다.
              </span>
            </span>
            <Checkbox
              aria-label="푸시 알림"
              checked={push}
              onChange={(e) => togglePush(e.target.checked)}
            />
          </label>

          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-sm font-medium text-text-primary">
              방해 금지 시간
            </p>
            <p className="text-xs text-text-secondary">
              이 시간대에는 푸시를 보내지 않습니다(설정한 시간대 기준).
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="quiet-start">시작</Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  className="w-32"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quiet-end">종료</Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  className="w-32"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={saveQuietHours}
              >
                방해 금지 시간 저장
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}

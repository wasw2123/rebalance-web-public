"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { logoutAll } from "@/lib/api/auth";
import { clearTokens } from "@/lib/auth/token";
import { useAuthStore } from "@/stores/authStore";
import { getErrorMessage } from "@/lib/errors";
import type { AuthProvider } from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/portfolio/confirm-dialog";
import { DeleteAccountDialog } from "./delete-account-dialog";

/**
 * 계정 섹션 — 전체 기기 로그아웃, 회원 탈퇴.
 * 전체 로그아웃은 모든 refresh token을 무효화하므로 현재 세션도 정리하고 /login으로 보낸다.
 */
export function AccountSection({
  authProvider,
}: {
  authProvider: AuthProvider;
}) {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  const logoutEverywhere = async () => {
    try {
      await logoutAll();
    } catch (e) {
      toast.error(getErrorMessage(e));
      return;
    }
    clearTokens();
    setUser(null);
    router.replace("/login");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>계정</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <Row
          title="전체 기기에서 로그아웃"
          description="이 계정으로 로그인된 다른 모든 기기의 세션을 종료합니다."
        >
          <ConfirmDialog
            triggerLabel="전체 로그아웃"
            triggerVariant="outline"
            title="전체 기기에서 로그아웃"
            description="모든 기기에서 로그아웃되어 다시 로그인해야 합니다."
            confirmLabel="로그아웃"
            confirmVariant="default"
            onConfirm={logoutEverywhere}
          />
        </Row>

        <Row
          title="회원 탈퇴"
          description="탈퇴 신청 후 14일 동안 복구할 수 있으며, 기간이 지나면 영구 삭제됩니다."
        >
          <DeleteAccountDialog authProvider={authProvider} />
        </Row>
      </CardContent>
    </Card>
  );
}

/** 설명 + 우측 액션 한 줄. */
function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border pt-4 first:border-0 first:pt-0">
      <div>
        <p className="text-sm font-medium text-text-primary">{title}</p>
        <p className="text-xs text-text-secondary">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

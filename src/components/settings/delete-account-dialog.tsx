"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteAccount } from "@/lib/api/auth";
import { getProviderToken } from "@/lib/auth/social";
import { clearTokens } from "@/lib/auth/token";
import { useAuthStore } from "@/stores/authStore";
import { getErrorMessage } from "@/lib/errors";
import type { AuthProvider, SocialProvider } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const PROVIDER_LABEL: Record<Exclude<AuthProvider, "local">, string> = {
  google: "Google",
  kakao: "Kakao",
  apple: "Apple",
};

/**
 * 회원 탈퇴 다이얼로그 — 재인증 후 탈퇴 신청(14일 grace 시작).
 * local은 비밀번호, 소셜은 provider 재인증 토큰으로 본인을 다시 확인한다.
 * 성공 시 로컬 토큰을 비우고 로그아웃 상태로 만든 뒤 /login으로 이동한다.
 */
export function DeleteAccountDialog({
  authProvider,
}: {
  authProvider: AuthProvider;
}) {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isLocal = authProvider === "local";

  const submit = async () => {
    setPending(true);
    setError(null);
    try {
      if (isLocal) {
        await deleteAccount({ password });
      } else {
        const providerToken = await getProviderToken(
          authProvider as SocialProvider,
        );
        await deleteAccount({ providerToken });
      }
      clearTokens();
      setUser(null);
      setOpen(false);
      toast.success(
        "탈퇴 신청이 접수되었습니다. 14일 안에 로그인하면 복구할 수 있습니다.",
      );
      router.replace("/login");
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive" size="sm" />}>
        회원 탈퇴
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>회원 탈퇴</DialogTitle>
          <DialogDescription>
            탈퇴를 신청하면 즉시 로그아웃되며 14일 동안 복구할 수 있습니다. 기간이
            지나면 계정과 데이터가 영구 삭제됩니다.
          </DialogDescription>
        </DialogHeader>

        {isLocal ? (
          <div className="space-y-1.5">
            <Label htmlFor="delete-password">비밀번호 확인</Label>
            <PasswordInput
              id="delete-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        ) : (
          <p className="text-sm text-text-secondary">
            {PROVIDER_LABEL[authProvider]} 재인증 후 탈퇴가 진행됩니다.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>취소</DialogClose>
          <Button
            variant="destructive"
            disabled={pending || (isLocal && !password)}
            onClick={submit}
          >
            {pending ? "처리 중…" : "탈퇴 신청"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

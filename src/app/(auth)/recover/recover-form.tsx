"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import { recoverRequest, recoverConfirm } from "@/lib/api/auth";
import { getProviderToken } from "@/lib/auth/social";
import { useAuthStore } from "@/stores/authStore";
import { getErrorMessage } from "@/lib/errors";
import { recoverSchema, recoverConfirmSchema } from "@/lib/validations/account";
import type { SocialProvider, TokenResponse } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const SOCIAL: { provider: SocialProvider; label: string }[] = [
  { provider: "google", label: "Google로 복구" },
  { provider: "kakao", label: "Kakao로 복구" },
];

/**
 * 계정 복구 폼 — 탈퇴 신청(grace 기간) 계정을 되살린다.
 * local은 이메일 6자리 코드, 소셜은 provider 재인증으로 본인을 확인한다.
 * 성공 시 발급된 토큰으로 로그인 상태를 복원하고 /portfolios로 이동한다.
 */
export function RecoverForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storeLogin = useAuthStore((s) => s.login);

  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const restore = async (tokens: TokenResponse) => {
    await storeLogin(tokens);
    router.replace("/portfolios");
  };

  const sendCode = async () => {
    const parsed = recoverSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "이메일을 확인해 주세요.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await recoverRequest({ email: parsed.data.email });
      setCodeSent(true);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setPending(false);
    }
  };

  const confirmWithCode = async () => {
    const parsed = recoverConfirmSchema.safeParse({ email, code });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "입력을 확인해 주세요.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const tokens = await recoverConfirm({
        email: parsed.data.email,
        code: parsed.data.code,
      });
      await restore(tokens);
    } catch (e) {
      setError(getErrorMessage(e));
      setPending(false);
    }
  };

  const confirmWithSocial = async (provider: SocialProvider) => {
    const parsed = recoverSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "이메일을 확인해 주세요.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const providerToken = await getProviderToken(provider);
      const tokens = await recoverConfirm({
        email: parsed.data.email,
        providerToken,
      });
      await restore(tokens);
    } catch (e) {
      setError(getErrorMessage(e));
      setPending(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>계정 복구</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-text-secondary">
          탈퇴 신청한 계정을 복구합니다. 가입 방식에 따라 이메일 코드 또는 소셜
          재인증으로 본인을 확인하세요.
        </p>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="recover-email">이메일</Label>
          <Input
            id="recover-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {!codeSent ? (
          <Button
            type="button"
            className="w-full"
            disabled={pending}
            onClick={sendCode}
          >
            {pending ? "전송 중…" : "복구 코드 받기"}
          </Button>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="recover-code">복구 코드</Label>
              <Input
                id="recover-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <Button
              type="button"
              className="w-full"
              disabled={pending}
              onClick={confirmWithCode}
            >
              {pending ? "복구 중…" : "계정 복구"}
            </Button>
          </>
        )}

        <div className="my-2 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          소셜 계정
          <span className="h-px flex-1 bg-border" />
        </div>
        {SOCIAL.map(({ provider, label }) => (
          <Button
            key={provider}
            type="button"
            variant="outline"
            className="w-full"
            disabled={pending}
            onClick={() => confirmWithSocial(provider)}
          >
            {label}
          </Button>
        ))}

        <div className="pt-2 text-center text-sm">
          <Link
            href="/login"
            className="text-muted-foreground hover:text-foreground"
          >
            로그인으로 돌아가기
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { verifyEmailSchema, type VerifyEmailInput } from "@/lib/validations/auth";
import { verifyEmail, resendVerification } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 이메일 인증 폼 — 메일로 받은 인증 코드(token) 입력 → verifyEmail.
 * 메일 링크로 ?token=가 오면 프리필한다. 재발송은 별도 액션(일 5회 제한은 백엔드 처리).
 * 인증 성공 시 /portfolios로 이동한다.
 */
export function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [resendState, setResendState] = useState<{
    status: "idle" | "sending" | "sent" | "error";
    message?: string;
  }>({ status: "idle" });
  // 재발송 쿨다운(초) — 일 5회 한도를 빠르게 소진하지 않도록 연타를 막는다.
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerifyEmailInput>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { token: searchParams.get("token") ?? "" },
  });

  const onSubmit = async (values: VerifyEmailInput) => {
    try {
      await verifyEmail(values);
      router.replace("/portfolios");
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
    }
  };

  const onResend = async () => {
    if (cooldown > 0) return;
    setResendState({ status: "sending" });
    try {
      await resendVerification();
      setResendState({
        status: "sent",
        message: "인증 메일을 다시 보냈습니다. (재발송은 하루 5회로 제한됩니다)",
      });
      setCooldown(60);
    } catch (err) {
      setResendState({ status: "error", message: getErrorMessage(err) });
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>이메일 인증</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-4 text-sm text-muted-foreground">
          가입하신 이메일로 받은 인증 코드를 입력해 주세요.
        </p>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="token">인증 코드</Label>
            <Input
              id="token"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              aria-invalid={errors.token ? true : undefined}
              aria-describedby={errors.token ? "token-error" : undefined}
              {...register("token")}
            />
            {errors.token && (
              <p
                id="token-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.token.message}
              </p>
            )}
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "확인 중…" : "인증 확인"}
          </Button>
        </form>

        <div className="mt-4 space-y-2">
          {resendState.message && (
            <p
              role="status"
              className={
                resendState.status === "error"
                  ? "text-xs text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {resendState.message}
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            disabled={resendState.status === "sending" || cooldown > 0}
            onClick={onResend}
          >
            {resendState.status === "sending"
              ? "재발송 중…"
              : cooldown > 0
                ? `재발송 (${cooldown}초)`
                : "인증 메일 재발송"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

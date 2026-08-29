"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { login as apiLogin } from "@/lib/api/auth";
import { consumeSessionExpired } from "@/lib/auth/token";
import { resolvePostLoginPath } from "@/lib/auth/post-login";
import { useAuthStore } from "@/stores/authStore";
import { getErrorMessage, getErrorCode, AUTH_ERROR_CODES } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SocialButtons } from "@/components/auth/social-buttons";

/**
 * 로그인 폼 — RHF + Zod. 제출 시 토큰 발급(apiLogin) → 세션 복원(authStore.login)
 * → 원래 가려던 곳(?redirect=) 또는 /portfolios로 이동. 서버 에러는 root 에러로 표시.
 * React Query 대신 1회성 async 제출(isSubmitting)로 처리한다.
 */
export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const storeLogin = useAuthStore((s) => s.login);
  const [remember, setRemember] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  // 탈퇴 신청(grace) 계정이면 복구 안내를 띄운다. 값은 프리필용 이메일.
  const [recoverEmail, setRecoverEmail] = useState<string | null>(null);

  useEffect(() => {
    // sessionStorage는 클라이언트 전용 → 마운트 후 1회 반영해 SSR 하이드레이션 불일치를 피한다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (consumeSessionExpired()) setSessionExpired(true);
  }, []);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginInput) => {
    try {
      const tokens = await apiLogin(values);
      await storeLogin(tokens, remember);
      // 인증 후 이동 정책은 resolvePostLoginPath에 일원화(소셜 로그인과 공유).
      const isVerified = useAuthStore.getState().user?.isVerified ?? false;
      router.replace(resolvePostLoginPath(isVerified, searchParams.get("redirect")));
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
      if (getErrorCode(err) === AUTH_ERROR_CODES.PENDING_DELETION) {
        setRecoverEmail(values.email);
      }
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>로그인</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          {sessionExpired && !errors.root && (
            <p role="status" className="text-sm text-warning">
              세션이 만료되어 로그아웃되었습니다. 다시 로그인해 주세요.
            </p>
          )}
          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}
          {recoverEmail && (
            <p className="text-sm">
              <Link
                href={`/recover?email=${encodeURIComponent(recoverEmail)}`}
                className="font-medium text-text-primary underline underline-offset-2"
              >
                계정 복구하기
              </Link>
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">이메일</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
              {...register("email")}
            />
            {errors.email && (
              <p
                id="email-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">비밀번호</Label>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password")}
            />
            {errors.password && (
              <p
                id="password-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="remember"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <Label htmlFor="remember" className="font-normal">
              로그인 유지
            </Label>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "로그인 중…" : "로그인"}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          또는
          <span className="h-px flex-1 bg-border" />
        </div>

        <SocialButtons />

        <div className="mt-4 flex justify-between text-sm text-muted-foreground">
          <Link href="/forgot-password" className="hover:text-foreground">
            비밀번호 찾기
          </Link>
          <Link href="/register" className="hover:text-foreground">
            회원가입
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

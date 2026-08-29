"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  resetPasswordSchema,
  type ResetPasswordInput,
  PASSWORD_MIN,
  PASSWORD_MAX,
} from "@/lib/validations/auth";
import { resetPassword } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 비밀번호 재설정 폼 — 메일 링크의 email/token을 프리필하고 새 비밀번호를 받는다.
 * 성공 시 /login으로 이동한다. 비밀번호 정책은 가입과 동일(8~72자, 2종 이상).
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: searchParams.get("email") ?? "",
      token: searchParams.get("token") ?? "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    try {
      await resetPassword({
        email: values.email,
        token: values.token,
        newPassword: values.newPassword,
      });
      router.replace("/login");
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>비밀번호 재설정</CardTitle>
      </CardHeader>
      <CardContent>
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
            <Label htmlFor="email">이메일</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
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
            <Label htmlFor="token">인증 토큰</Label>
            <Input
              id="token"
              type="text"
              autoComplete="one-time-code"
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

          <div className="space-y-1.5">
            <Label htmlFor="newPassword">새 비밀번호</Label>
            <PasswordInput
              id="newPassword"
              autoComplete="new-password"
              aria-invalid={errors.newPassword ? true : undefined}
              aria-describedby={
                errors.newPassword ? "newPassword-error" : undefined
              }
              {...register("newPassword")}
            />
            {errors.newPassword ? (
              <p
                id="newPassword-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.newPassword.message}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {PASSWORD_MIN}~{PASSWORD_MAX}자, 영문 대/소문자·숫자·특수문자 중
                2가지 이상 조합
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">새 비밀번호 확인</Label>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={
                errors.confirmPassword ? "confirmPassword-error" : undefined
              }
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p
                id="confirmPassword-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "변경 중…" : "비밀번호 변경"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          <Link href="/login" className="text-primary hover:underline">
            로그인으로 돌아가기
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

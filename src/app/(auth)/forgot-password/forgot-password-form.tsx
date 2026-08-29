"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/lib/validations/auth";
import { forgotPassword } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/errors";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * 비밀번호 찾기 폼 — 이메일 입력 → forgotPassword.
 * 이메일 열거 방지: 계정 존재 여부와 무관하게 동일한 중립 안내를 보여준다
 * (백엔드가 항상 동일 응답). rate limit 등 실제 에러만 별도 노출.
 */
export function ForgotPasswordForm() {
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    try {
      await forgotPassword(values);
      setSentEmail(values.email);
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>비밀번호 찾기</CardTitle>
      </CardHeader>
      <CardContent>
        {sentEmail !== null ? (
          <div className="space-y-4">
            <p role="status" className="text-sm text-muted-foreground">
              입력하신 이메일이 가입되어 있다면 비밀번호 재설정 코드를
              보냈습니다. 메일함을 확인하고 아래에서 코드를 입력해 주세요.
            </p>
            <Link
              href={`/reset-password?email=${encodeURIComponent(sentEmail)}`}
              className={buttonVariants({ className: "w-full" })}
            >
              재설정 코드 입력하기
            </Link>
          </div>
        ) : (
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
            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "전송 중…" : "재설정 메일 받기"}
            </Button>
          </form>
        )}

        <p className="mt-4 text-center text-sm text-muted-foreground">
          <Link href="/login" className="text-primary hover:underline">
            로그인으로 돌아가기
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

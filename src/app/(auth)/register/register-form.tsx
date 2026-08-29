"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  registerSchema,
  type RegisterInput,
  PASSWORD_MIN,
  PASSWORD_MAX,
} from "@/lib/validations/auth";
import { register as apiRegister } from "@/lib/api/auth";
import { useAuthStore } from "@/stores/authStore";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SocialButtons } from "@/components/auth/social-buttons";

/**
 * 회원가입 폼 — RHF + Zod. 약관·개인정보 동의(필수)·마케팅(선택) 체크박스.
 * 제출 시 register로 토큰 발급(가입 직후 미인증 상태) → authStore.login →
 * /verify-email로 이동해 이메일 인증을 유도한다.
 */
export function RegisterForm() {
  const router = useRouter();
  const storeLogin = useAuthStore((s) => s.login);

  const {
    register,
    handleSubmit,
    setError,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      displayName: "",
      agreedTerms: false,
      agreedPrivacy: false,
      agreedMarketing: false,
    },
  });

  const [agreedTerms, agreedPrivacy, agreedMarketing] = useWatch({
    control,
    name: ["agreedTerms", "agreedPrivacy", "agreedMarketing"],
  });
  const allAgreed = agreedTerms && agreedPrivacy && agreedMarketing;

  const toggleAll = (checked: boolean) => {
    const opts = { shouldValidate: true } as const;
    setValue("agreedTerms", checked, opts);
    setValue("agreedPrivacy", checked, opts);
    setValue("agreedMarketing", checked, opts);
  };

  const onSubmit = async (values: RegisterInput) => {
    try {
      const tokens = await apiRegister({
        email: values.email,
        password: values.password,
        displayName: values.displayName || undefined,
        agreedTerms: values.agreedTerms,
        agreedPrivacy: values.agreedPrivacy,
        agreedMarketing: values.agreedMarketing,
      });
      await storeLogin(tokens);
      router.replace("/verify-email");
    } catch (err) {
      setError("root", { message: getErrorMessage(err) });
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>회원가입</CardTitle>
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
              autoComplete="new-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "password-error" : undefined}
              {...register("password")}
            />
            {errors.password ? (
              <p
                id="password-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.password.message}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {PASSWORD_MIN}~{PASSWORD_MAX}자, 영문 대/소문자·숫자·특수문자 중
                2가지 이상 조합
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">비밀번호 확인</Label>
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

          <div className="space-y-1.5">
            <Label htmlFor="displayName">
              이름 <span className="text-muted-foreground">(선택)</span>
            </Label>
            <Input
              id="displayName"
              type="text"
              autoComplete="nickname"
              aria-invalid={errors.displayName ? true : undefined}
              aria-describedby={
                errors.displayName ? "displayName-error" : undefined
              }
              {...register("displayName")}
            />
            {errors.displayName && (
              <p
                id="displayName-error"
                aria-live="polite"
                className="text-xs text-destructive"
              >
                {errors.displayName.message}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-2 border-b border-border pb-2">
              <Checkbox
                id="agreeAll"
                checked={allAgreed}
                onChange={(e) => toggleAll(e.target.checked)}
              />
              <Label htmlFor="agreeAll">전체 동의</Label>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="agreedTerms" {...register("agreedTerms")} />
              <Label htmlFor="agreedTerms" className="font-normal">
                <span className="text-destructive">[필수]</span> 이용약관 동의
              </Label>
              <Link
                href="/legal/terms"
                target="_blank"
                className="ml-auto text-xs text-primary hover:underline"
              >
                보기
              </Link>
            </div>
            {errors.agreedTerms && (
              <p className="text-xs text-destructive">
                {errors.agreedTerms.message}
              </p>
            )}

            <div className="flex items-center gap-2">
              <Checkbox id="agreedPrivacy" {...register("agreedPrivacy")} />
              <Label htmlFor="agreedPrivacy" className="font-normal">
                <span className="text-destructive">[필수]</span> 개인정보 처리방침
                동의
              </Label>
              <Link
                href="/legal/privacy"
                target="_blank"
                className="ml-auto text-xs text-primary hover:underline"
              >
                보기
              </Link>
            </div>
            {errors.agreedPrivacy && (
              <p className="text-xs text-destructive">
                {errors.agreedPrivacy.message}
              </p>
            )}

            <div className="flex items-center gap-2">
              <Checkbox id="agreedMarketing" {...register("agreedMarketing")} />
              <Label htmlFor="agreedMarketing" className="font-normal">
                <span className="text-muted-foreground">[선택]</span> 마케팅 정보
                수신 동의
              </Label>
            </div>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "가입 중…" : "회원가입"}
          </Button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          또는
          <span className="h-px flex-1 bg-border" />
        </div>

        <SocialButtons />

        <p className="mt-4 text-center text-sm text-muted-foreground">
          이미 계정이 있으신가요?{" "}
          <Link href="/login" className="text-primary hover:underline">
            로그인
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

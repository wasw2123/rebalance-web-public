"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { useUpdateUser } from "@/hooks/user";
import { changePassword } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/errors";
import {
  displayNameSchema,
  changePasswordSchema,
  type DisplayNameInput,
  type ChangePasswordInput,
} from "@/lib/validations/account";
import type { AuthProvider, UserResponse } from "@/types/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const PROVIDER_LABEL: Record<AuthProvider, string> = {
  local: "이메일",
  google: "Google",
  kakao: "Kakao",
  apple: "Apple",
};

/**
 * 프로필 섹션 — 이메일·가입 방식(읽기 전용), 표시 이름 수정, 비밀번호 변경(local만).
 * 소셜 가입자는 서버에 비밀번호가 없으므로 변경 폼을 노출하지 않는다.
 */
export function ProfileSection({ user }: { user: UserResponse }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>프로필</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-text-secondary">이메일 주소</dt>
          <dd className="text-text-primary">{user.email}</dd>
          <dt className="text-text-secondary">가입 방식</dt>
          <dd className="text-text-primary">{PROVIDER_LABEL[user.authProvider]}</dd>
        </dl>

        <DisplayNameForm current={user.displayName} />

        {user.authProvider === "local" && (
          <div className="border-t border-border pt-6">
            <PasswordForm />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** 표시 이름 수정 폼 — 성공 시 authStore.user 갱신(useUpdateUser). */
function DisplayNameForm({ current }: { current: string }) {
  const update = useUpdateUser();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DisplayNameInput>({
    resolver: zodResolver(displayNameSchema),
    defaultValues: { displayName: current },
  });

  const onSubmit = (values: DisplayNameInput) => {
    update.mutate(values, {
      onSuccess: () => toast.success("프로필을 저장했습니다."),
      onError: (e) => toast.error(getErrorMessage(e)),
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-1.5">
      <Label htmlFor="displayName">표시 이름</Label>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <Input
            id="displayName"
            aria-invalid={errors.displayName ? true : undefined}
            {...register("displayName")}
          />
          {errors.displayName && (
            <p aria-live="polite" className="mt-1 text-xs text-destructive">
              {errors.displayName.message}
            </p>
          )}
        </div>
        <Button type="submit" variant="outline" disabled={update.isPending}>
          저장
        </Button>
      </div>
    </form>
  );
}

/** 비밀번호 변경 폼(local 전용) — 1회성 async 제출. 성공 시 토스트 + 폼 초기화. */
function PasswordForm() {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async (values: ChangePasswordInput) => {
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success("비밀번호를 변경했습니다.");
      reset();
    } catch (e) {
      setError("root", { message: getErrorMessage(e) });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <p className="text-sm font-medium text-text-primary">비밀번호 변경</p>
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <Field
        id="currentPassword"
        label="현재 비밀번호"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register("currentPassword")}
      />
      <Field
        id="newPassword"
        label="새 비밀번호"
        autoComplete="new-password"
        error={errors.newPassword?.message}
        {...register("newPassword")}
      />
      <Field
        id="confirmPassword"
        label="새 비밀번호 확인"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <Button type="submit" variant="outline" disabled={isSubmitting}>
        {isSubmitting ? "변경 중…" : "비밀번호 변경"}
      </Button>
    </form>
  );
}

/** 비밀번호 입력 한 줄(라벨 + PasswordInput + 에러). register spread를 그대로 받는다. */
function Field({
  id,
  label,
  error,
  ...rest
}: React.ComponentProps<typeof PasswordInput> & {
  id: string;
  label: string;
  error?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <PasswordInput id={id} aria-invalid={error ? true : undefined} {...rest} />
      {error && (
        <p aria-live="polite" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

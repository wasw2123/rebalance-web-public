/**
 * 계정 관리 폼 검증 스키마 (Phase 6) — 비밀번호 변경·표시이름·계정 복구.
 *
 * 비밀번호 정책(passwordPolicy)과 이메일 정규화(email)는 validations/auth.ts의
 * 검증자를 재사용해 가입/로그인과 동일 규칙을 보장한다(중복 정의 방지).
 */
import { z } from "zod";

import { passwordPolicy, email } from "./auth";

/**
 * 비밀번호 변경 — 현재 비밀번호 + 새 비밀번호(정책) + 확인 일치.
 * 새 비밀번호가 현재와 동일하면 거부한다(백엔드 AUTH_PASSWORD_SAME_AS_CURRENT 선검증).
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "현재 비밀번호를 입력해 주세요."),
    newPassword: passwordPolicy,
    confirmPassword: z.string().min(1, "새 비밀번호를 한 번 더 입력해 주세요."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    message: "기존 비밀번호와 다른 비밀번호를 입력해 주세요.",
    path: ["newPassword"],
  });

/** 표시이름(닉네임) — 1~50자(백엔드 UpdateUserRequest와 동일). */
export const displayNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "이름을 입력해 주세요.")
    .max(50, "이름은 최대 50자까지 가능합니다."),
});

/** 계정 복구 1단계 — 이메일만. local은 이 이메일로 6자리 코드를 받는다. */
export const recoverSchema = z.object({ email });

/** 계정 복구 2단계(local) — 이메일 + 6자리 숫자 코드. */
export const recoverConfirmSchema = z.object({
  email,
  code: z.string().regex(/^\d{6}$/, "6자리 숫자 코드를 입력해 주세요."),
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type DisplayNameInput = z.infer<typeof displayNameSchema>;
export type RecoverInput = z.infer<typeof recoverSchema>;
export type RecoverConfirmInput = z.infer<typeof recoverConfirmSchema>;

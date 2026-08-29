/**
 * 인증 폼 검증 스키마 (Zod) — React Hook Form과 함께 사용한다.
 *
 * 비밀번호 정책(docs/backend/ARCHITECTURE.md): 8~72자, 대문자·소문자·숫자·특수문자
 * 중 2종류 이상 조합. 백엔드와 동일 규칙을 클라이언트에서 선검증해 왕복을 줄인다.
 */
import { z } from "zod";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

/** 비밀번호 문자 종류 4가지 — 이 중 2종류 이상 포함되어야 한다. */
const PASSWORD_CLASSES = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/];

function countCharClasses(value: string): number {
  return PASSWORD_CLASSES.filter((re) => re.test(value)).length;
}

/**
 * 신규/재설정 비밀번호 정책 검증 (로그인은 기존 비밀번호이므로 적용하지 않는다).
 * 비밀번호 변경(validations/account.ts) 등 다른 폼에서도 재사용하므로 export 한다.
 */
export const passwordPolicy = z
  .string()
  .min(PASSWORD_MIN, `비밀번호는 최소 ${PASSWORD_MIN}자 이상이어야 합니다.`)
  .max(PASSWORD_MAX, `비밀번호는 최대 ${PASSWORD_MAX}자까지 가능합니다.`)
  .refine(
    (val) => countCharClasses(val) >= 2,
    "영문 대문자·소문자·숫자·특수문자 중 2가지 이상을 조합해야 합니다.",
  );

/**
 * 이메일 필드 — 제출 전 공백 제거 + 소문자화하여 대소문자/공백으로 인한
 * 로그인·가입 불일치를 막는다. 계정 복구(validations/account.ts)에서도 재사용한다.
 */
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("올바른 이메일 형식이 아닙니다."));

/** 필수 동의 체크박스: 체크(true)되지 않으면 거부 */
const requiredAgreement = (label: string) =>
  z.boolean().refine((v) => v === true, `${label}에 동의해 주세요.`);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "비밀번호를 입력해 주세요."),
});

export const registerSchema = z
  .object({
    email,
    password: passwordPolicy,
    confirmPassword: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
    displayName: z
      .string()
      .max(50, "이름은 최대 50자까지 가능합니다.")
      .optional(),
    agreedTerms: requiredAgreement("이용약관"),
    agreedPrivacy: requiredAgreement("개인정보 처리방침"),
    agreedMarketing: z.boolean().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    email,
    token: z.string().min(1, "인증 토큰을 입력해 주세요."),
    newPassword: passwordPolicy,
    confirmPassword: z.string().min(1, "비밀번호를 한 번 더 입력해 주세요."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "비밀번호가 일치하지 않습니다.",
    path: ["confirmPassword"],
  });

export const verifyEmailSchema = z.object({
  token: z.string().min(1, "인증 토큰을 입력해 주세요."),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

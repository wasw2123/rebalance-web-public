"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";

import type { SocialProvider } from "@/types/api";
import { getProviderToken } from "@/lib/auth/social";
import { socialLogin } from "@/lib/api/auth";
import { useAuthStore } from "@/stores/authStore";
import { resolvePostLoginPath } from "@/lib/auth/post-login";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";



function SocialButtonsInner() {
  const router = useRouter();
  const storeLogin = useAuthStore((s) => s.login);
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  const completeLogin = async (
    provider: SocialProvider,
    payload: { idToken?: string; code?: string }
  ) => {
    try {
      const tokens = await socialLogin({
        provider,
        ...payload,
        agreedTerms: true,
        agreedPrivacy: true,
        agreedMarketing: false,
      });
      await storeLogin(tokens);
      const isVerified = useAuthStore.getState().user?.isVerified ?? false;
      router.replace(resolvePostLoginPath(isVerified));
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(null);
    }
  };

  const loginGoogle = useGoogleLogin({
    flow: "auth-code",
    ux_mode: "popup",
    onSuccess: async (codeResponse) => {
      setError(null);
      setPending("google");
      await completeLogin("google", { code: codeResponse.code });
    },
    onError: (errorResponse) => {
      console.warn("[social] Google login error:", errorResponse);
      setError("Google 로그인이 취소되었거나 실패했습니다.");
      setPending(null);
    },
  });

  const handleGoogle = () => {
    setError(null);
    loginGoogle();
  };

  const handleKakao = async () => {
    setError(null);
    try {
      const idToken = await getProviderToken("kakao");
      setPending("kakao");
      await completeLogin("kakao", { idToken });
    } catch (err) {
      setError(getErrorMessage(err));
      setPending(null);
    }
  };

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {/* 100% 커스텀 Google 버튼 (다크 테마) */}
      <Button
        type="button"
        variant="outline"
        className="w-full flex items-center justify-center gap-2 h-[40px] font-semibold"
        disabled={pending !== null}
        onClick={handleGoogle}
      >
        {pending === "google" ? (
          "진행 중…"
        ) : (
          <>
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M17.64 9.20455C17.64 8.56636 17.5827 7.95273 17.4764 7.36364H9V10.845H13.8436C13.635 11.97 13.0009 12.9232 12.0477 13.5614V15.8195H14.9564C16.6582 14.2527 17.64 11.9455 17.64 9.20455Z"
                fill="#4285F4"
              />
              <path
                d="M9 18C11.43 18 13.4673 17.1941 14.9564 15.8195L12.0477 13.5614C11.2418 14.1014 10.2109 14.4205 9 14.4205C6.65591 14.4205 4.67182 12.8373 3.96409 10.71H0.957275V13.0418C2.43818 15.9832 5.48182 18 9 18Z"
                fill="#34A853"
              />
              <path
                d="M3.96409 10.71C3.78409 10.17 3.68182 9.59318 3.68182 9C3.68182 8.40682 3.78409 7.83 3.96409 7.29V4.95818H0.957275C0.347727 6.17318 0 7.54773 0 9C0 10.4523 0.347727 11.8268 0.957275 13.0418L3.96409 10.71Z"
                fill="#FBBC05"
              />
              <path
                d="M9 3.57955C10.3214 3.57955 11.5077 4.03364 12.4405 4.92545L15.0218 2.34409C13.4632 0.891818 11.4259 0 9 0C5.48182 0 2.43818 2.01682 0.957275 4.95818L3.96409 7.29C4.67182 5.16273 6.65591 3.57955 9 3.57955Z"
                fill="#EA4335"
              />
            </svg>
            Google로 계속하기
          </>
        )}
      </Button>

      {/* 카카오 공식 디자인을 반영한 버튼 */}
      <Button
        type="button"
        className="w-full bg-[#FEE500] hover:bg-[#FEE500]/90 text-black/85 border-none flex items-center justify-center gap-2 h-[40px] font-semibold"
        disabled={pending !== null}
        onClick={handleKakao}
      >
        {pending === "kakao" ? (
          "진행 중…"
        ) : (
          <>
            <svg
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="currentColor"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M9 2C4.029 2 0 4.966 0 8.625C0 10.985 1.547 13.064 3.96 14.249C3.766 14.839 2.871 17.568 2.83 17.702C2.805 17.784 2.868 17.848 2.942 17.838C3.125 17.813 6.068 15.82 7.07 15.112C7.694 15.201 8.337 15.25 9 15.25C13.971 15.25 18 12.284 18 8.625C18 4.966 13.971 2 9 2Z"
              />
            </svg>
            카카오 로그인
          </>
        )}
      </Button>

      <p className="text-center text-xs text-muted-foreground break-keep pt-2">
        소셜 로그인 시 이용약관 및 개인정보 처리방침에 동의하는 것으로
        간주됩니다.
      </p>
    </div>
  );
}

export function SocialButtons() {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  if (!clientId) {
    return (
      <p className="text-sm text-destructive text-center">
        Google Client ID가 설정되지 않았습니다.
      </p>
    );
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <SocialButtonsInner />
    </GoogleOAuthProvider>
  );
}

/**
 * 소셜 로그인 SDK 토큰 획득 — provider SDK를 동적 로드해 토큰을 얻는다.
 *
 * 백엔드는 이 토큰을 `idToken` 필드로 받아 검증한다(API_RESPONSE_CONTRACT):
 *  - google: GIS의 id_token(credential)
 *  - kakao : Kakao SDK의 access_token (필드명은 idToken으로 공통)
 *
 * ⚠️ NEXT_PUBLIC_GOOGLE_CLIENT_ID / NEXT_PUBLIC_KAKAO_JS_KEY 가 필요하다.
 * 키 미발급 상태에서는 친절한 에러를 던져 버튼이 "설정 필요"를 안내하게 한다.
 * (SDK 호출부는 키 발급 후 실기기 검증 필요 — 단위 테스트는 오케스트레이션만 다룬다.)
 */
import type { SocialProvider } from "@/types/api";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const KAKAO_JS_KEY = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

const SCRIPT_SRC: Record<SocialProvider, string> = {
  google: "https://accounts.google.com/gsi/client",
  kakao: "https://t1.kakaocdn.net/kakao_js_sdk/1.43.1/kakao.min.js",
};

interface GoogleIdConfig {
  client_id: string;
  callback: (res: { credential?: string }) => void;
  ux_mode?: "popup" | "redirect";
}
interface GsiButtonConfig {
  type?: "standard" | "icon";
  theme?: "outline" | "filled_blue" | "filled_black";
  size?: "large" | "medium" | "small";
  text?: "signin_with" | "signup_with" | "continue_with" | "signin";
  shape?: "rectangular" | "pill" | "circle" | "square";
  locale?: string;
  width?: number;
}
interface KakaoAuthObj {
  access_token: string;
}
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: GoogleIdConfig) => void;
          renderButton: (parent: HTMLElement, options: GsiButtonConfig) => void;
        };
      };
    };
    Kakao?: {
      isInitialized: () => boolean;
      init: (key: string) => void;
      Auth: {
        login: (opts: {
          success: (authObj: KakaoAuthObj) => void;
          fail: (err: unknown) => void;
        }) => void;
      };
    };
  }
}

export function isProviderConfigured(provider: SocialProvider): boolean {
  return provider === "google" ? !!GOOGLE_CLIENT_ID : !!KAKAO_JS_KEY;
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error("소셜 로그인 SDK를 불러오지 못했습니다."));
    document.head.appendChild(el);
  });
}

/**
 * Google 로그인: @react-oauth/google의 useGoogleLogin 훅을 사용하여 처리하므로 이곳에서 제외.
 */
async function getKakaoToken(): Promise<string> {
  await loadScript(SCRIPT_SRC.kakao);
  const Kakao = window.Kakao;
  if (!Kakao) throw new Error("Kakao SDK 초기화 실패");
  if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY as string);
  return new Promise((resolve, reject) => {
    Kakao.Auth.login({
      success: (authObj) => resolve(authObj.access_token),
      fail: () => reject(new Error("Kakao 인증이 취소되었습니다.")),
    });
  });
}

/** provider SDK로 인증 토큰을 획득한다. 키 미설정 시 친절한 에러를 던진다. */
export function getProviderToken(provider: SocialProvider): Promise<string> {
  if (!isProviderConfigured(provider)) {
    return Promise.reject(
      new Error(
        "소셜 로그인이 아직 설정되지 않았습니다. 이메일 로그인을 이용해 주세요.",
      ),
    );
  }
  if (provider === "google") {
    return Promise.reject(new Error("Google 로그인은 react-oauth/google 훅을 통해 처리됩니다."));
  }
  return getKakaoToken();
}

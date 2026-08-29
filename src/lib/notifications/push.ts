/**
 * 웹 푸시 활성/비활성 — 권한 요청 → SW 등록 → FCM 토큰 발급 → 서버 등록/삭제.
 *
 * throw 대신 결과 객체({ ok, reason })를 반환해 호출부(설정 페이지)가 미설정·미지원·
 * 권한 거부를 토스트로 분기 처리하게 한다. env 미설정이면 graceful no-op.
 */
import {
  isFirebaseConfigured,
  firebaseSwUrl,
  getFcmToken,
} from "@/lib/firebase";
import { putFcmToken, deleteFcmToken } from "@/lib/api/users";

export type PushFailReason =
  | "unconfigured"
  | "unsupported"
  | "denied"
  | "error";

export type PushResult =
  | { ok: true }
  | { ok: false; reason: PushFailReason; message: string };

function browserSupportsPush(): boolean {
  return (
    typeof Notification !== "undefined" &&
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator
  );
}

/** 웹 푸시 활성화: 권한 요청 → SW 등록 → 토큰 발급 → PUT /fcm-token. */
export async function enableWebPush(): Promise<PushResult> {
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "웹 푸시 설정이 없어 알림을 받을 수 없습니다.",
    };
  }
  if (!browserSupportsPush()) {
    return {
      ok: false,
      reason: "unsupported",
      message: "이 브라우저는 웹 푸시를 지원하지 않습니다.",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      reason: "denied",
      message: "브라우저 알림 권한이 거부되었습니다.",
    };
  }

  try {
    const registration = await navigator.serviceWorker.register(
      firebaseSwUrl(),
    );
    const token = await getFcmToken(registration);
    if (!token) {
      return { ok: false, reason: "error", message: "토큰 발급에 실패했습니다." };
    }
    await putFcmToken({ fcmToken: token, platform: "web" });
    return { ok: true };
  } catch {
    return { ok: false, reason: "error", message: "푸시 등록에 실패했습니다." };
  }
}

/** 웹 푸시 비활성화: 현재 토큰을 받아 DELETE /fcm-token. 미설정/실패해도 ok(서버 플래그 우선). */
export async function disableWebPush(): Promise<PushResult> {
  if (!isFirebaseConfigured() || !browserSupportsPush()) return { ok: true };
  try {
    // getRegistration(clientURL)은 페이지 URL로 scope를 매칭하는 API다. 여기선 현재
    // 페이지의 등록(인자 없이)을 조회한다 — SW 스크립트 URL을 넘기지 않는다.
    const registration = await navigator.serviceWorker.getRegistration();
    const token = await getFcmToken(registration ?? undefined);
    if (token) await deleteFcmToken({ fcmToken: token });
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

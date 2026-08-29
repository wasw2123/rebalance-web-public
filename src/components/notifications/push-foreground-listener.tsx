"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { onForegroundMessage } from "@/lib/firebase";

/**
 * 포그라운드(앱이 떠 있을 때) FCM 메시지를 sonner 토스트로 표시한다.
 * 렌더 없는 부수효과 컴포넌트 — (main) 레이아웃에 한 번 마운트한다.
 * Firebase 미설정/미지원이면 onForegroundMessage가 no-op 해제 함수를 준다.
 */
export function PushForegroundListener() {
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let active = true;
    onForegroundMessage((payload) => {
      const title = payload.notification?.title ?? "알림";
      toast(title, { description: payload.notification?.body });
    }).then((un) => {
      if (active) unsubscribe = un;
      else un();
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  return null;
}

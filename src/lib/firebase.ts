/**
 * Firebase 초기화 + 웹 푸시(FCM Messaging) 헬퍼.
 *
 * 설정은 모두 NEXT_PUBLIC_* env로 주입한다(클라이언트 노출 필요). 값이 없으면
 * isFirebaseConfigured()=false로 푸시 기능을 graceful no-op 처리한다.
 * 앱은 lazy 초기화하고, Messaging은 브라우저 지원(isSupported) 확인 후 생성한다.
 */
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
  type MessagePayload,
} from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

/** 푸시에 필요한 필수 config가 모두 있는지. 없으면 푸시 기능을 비활성한다. */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId &&
      VAPID_KEY,
  );
}

/** 서비스워커가 읽을 수 있도록 config를 쿼리스트링으로 실은 SW 등록 URL. */
export function firebaseSwUrl(): string {
  const params = new URLSearchParams();
  if (firebaseConfig.apiKey) params.set("apiKey", firebaseConfig.apiKey);
  if (firebaseConfig.authDomain)
    params.set("authDomain", firebaseConfig.authDomain);
  if (firebaseConfig.projectId)
    params.set("projectId", firebaseConfig.projectId);
  if (firebaseConfig.storageBucket)
    params.set("storageBucket", firebaseConfig.storageBucket);
  if (firebaseConfig.messagingSenderId)
    params.set("messagingSenderId", firebaseConfig.messagingSenderId);
  if (firebaseConfig.appId) params.set("appId", firebaseConfig.appId);
  return `/firebase-messaging-sw.js?${params.toString()}`;
}

function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

async function getMessagingIfSupported() {
  if (!isFirebaseConfigured()) return null;
  if (!(await isSupported())) return null;
  return getMessaging(getFirebaseApp());
}

/**
 * FCM 등록 토큰 발급. 미설정/미지원이면 null.
 * SW 등록 객체를 넘기면 그 SW로 푸시를 수신한다(config 쿼리스트링 주입용).
 */
export async function getFcmToken(
  serviceWorkerRegistration?: ServiceWorkerRegistration,
): Promise<string | null> {
  const messaging = await getMessagingIfSupported();
  if (!messaging || !VAPID_KEY) return null;
  return getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration,
  });
}

/** 포그라운드 메시지 구독. 미지원이면 no-op 해제 함수를 반환한다. */
export async function onForegroundMessage(
  cb: (payload: MessagePayload) => void,
): Promise<() => void> {
  const messaging = await getMessagingIfSupported();
  if (!messaging) return () => {};
  return onMessage(messaging, cb);
}

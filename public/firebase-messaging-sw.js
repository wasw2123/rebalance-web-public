/* global importScripts, firebase, self */
// FCM 백그라운드 메시지 서비스워커.
// 정적 파일이라 빌드 시 env를 못 읽으므로, 클라이언트가 등록할 때 쿼리스트링으로
// Firebase config를 주입한다(firebaseSwUrl). compat SDK 버전은 설치된 firebase와 맞춘다.
importScripts(
  "https://www.gstatic.com/firebasejs/12.14.0/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/12.14.0/firebase-messaging-compat.js",
);

const params = new URL(self.location).searchParams;
const firebaseConfig = {
  apiKey: params.get("apiKey"),
  authDomain: params.get("authDomain"),
  projectId: params.get("projectId"),
  storageBucket: params.get("storageBucket"),
  messagingSenderId: params.get("messagingSenderId"),
  appId: params.get("appId"),
};

if (firebaseConfig.apiKey && firebaseConfig.projectId) {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title ?? "알림";
    self.registration.showNotification(title, {
      body: payload.notification?.body,
      data: payload.data,
    });
  });
}

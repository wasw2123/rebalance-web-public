import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/firebase", () => ({
  isFirebaseConfigured: vi.fn(),
  firebaseSwUrl: vi.fn(() => "/firebase-messaging-sw.js?apiKey=x"),
  getFcmToken: vi.fn(),
  onForegroundMessage: vi.fn(),
}));
vi.mock("@/lib/api/users", () => ({
  putFcmToken: vi.fn(() => Promise.resolve({ message: "ok" })),
  deleteFcmToken: vi.fn(() => Promise.resolve({ message: "ok" })),
}));

import * as firebase from "@/lib/firebase";
import * as usersApi from "@/lib/api/users";
import { enableWebPush, disableWebPush } from "./push";

const isConfigured = vi.mocked(firebase.isFirebaseConfigured);
const getFcmToken = vi.mocked(firebase.getFcmToken);
const putFcmToken = vi.mocked(usersApi.putFcmToken);
const deleteFcmToken = vi.mocked(usersApi.deleteFcmToken);

const requestPermission = vi.fn();
const register = vi.fn(() => Promise.resolve({} as ServiceWorkerRegistration));
const getRegistration = vi.fn(() =>
  Promise.resolve({} as ServiceWorkerRegistration),
);

function stubBrowserPush(permission: NotificationPermission = "granted") {
  requestPermission.mockResolvedValue(permission);
  vi.stubGlobal("Notification", { requestPermission, permission });
  Object.defineProperty(navigator, "serviceWorker", {
    value: { register, getRegistration },
    configurable: true,
  });
}

beforeEach(() => {
  isConfigured.mockReset().mockReturnValue(true);
  getFcmToken.mockReset().mockResolvedValue("tok-123");
  putFcmToken.mockClear();
  deleteFcmToken.mockClear();
  requestPermission.mockReset();
  register.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("enableWebPush", () => {
  it("설정·지원·권한 허용 시 토큰을 등록한다", async () => {
    stubBrowserPush("granted");
    const res = await enableWebPush();
    expect(res.ok).toBe(true);
    expect(putFcmToken).toHaveBeenCalledWith({
      fcmToken: "tok-123",
      platform: "web",
    });
  });

  it("Firebase 미설정이면 unconfigured", async () => {
    isConfigured.mockReturnValue(false);
    stubBrowserPush("granted");
    const res = await enableWebPush();
    expect(res).toEqual(
      expect.objectContaining({ ok: false, reason: "unconfigured" }),
    );
    expect(putFcmToken).not.toHaveBeenCalled();
  });

  it("권한 거부면 denied + 토큰 미등록", async () => {
    stubBrowserPush("denied");
    const res = await enableWebPush();
    expect(res).toEqual(
      expect.objectContaining({ ok: false, reason: "denied" }),
    );
    expect(putFcmToken).not.toHaveBeenCalled();
  });

  it("Notification 미지원이면 unsupported", async () => {
    isConfigured.mockReturnValue(true);
    vi.stubGlobal("Notification", undefined);
    const res = await enableWebPush();
    expect(res).toEqual(
      expect.objectContaining({ ok: false, reason: "unsupported" }),
    );
    expect(putFcmToken).not.toHaveBeenCalled();
  });
});

describe("disableWebPush", () => {
  it("현재 토큰을 받아 삭제한다", async () => {
    stubBrowserPush("granted");
    const res = await disableWebPush();
    expect(res.ok).toBe(true);
    expect(deleteFcmToken).toHaveBeenCalledWith({ fcmToken: "tok-123" });
    // getRegistration은 페이지 URL용 API라 인자 없이 현재 등록을 조회해야 한다
    // (SW 스크립트 URL을 넘기지 않는다)
    expect(getRegistration).toHaveBeenCalledWith();
  });

  it("미설정이면 삭제 없이 ok", async () => {
    isConfigured.mockReturnValue(false);
    const res = await disableWebPush();
    expect(res.ok).toBe(true);
    expect(deleteFcmToken).not.toHaveBeenCalled();
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/api/client", () => ({
  api: {
    get: vi.fn(() => Promise.resolve({})),
    post: vi.fn(() => Promise.resolve({})),
    patch: vi.fn(() => Promise.resolve({})),
    put: vi.fn(() => Promise.resolve({})),
    delete: vi.fn(() => Promise.resolve({})),
  },
}));

import { api } from "@/lib/api/client";
import {
  getCurrentUser,
  updateUser,
  getUserConfig,
  updateUserConfig,
  putFcmToken,
  deleteFcmToken,
} from "./users";

const get = vi.mocked(api.get);
const patch = vi.mocked(api.patch);
const put = vi.mocked(api.put);
const del = vi.mocked(api.delete);

beforeEach(() => {
  get.mockClear();
  patch.mockClear();
  put.mockClear();
  del.mockClear();
});

describe("사용자 API 함수", () => {
  it("getCurrentUser() → GET /users/me", () => {
    getCurrentUser();
    expect(get).toHaveBeenCalledWith("/users/me");
  });

  it("updateUser(body) → PATCH /users/me (바디 전달)", () => {
    updateUser({ displayName: "새이름" });
    expect(patch).toHaveBeenCalledWith("/users/me", { displayName: "새이름" });
  });

  it("getUserConfig() → GET /users/me/config", () => {
    getUserConfig();
    expect(get).toHaveBeenCalledWith("/users/me/config");
  });

  it("updateUserConfig(body) → PATCH /users/me/config (바디 전달)", () => {
    const body = { pushEnabled: false, quietHoursStart: "22:00" };
    updateUserConfig(body);
    expect(patch).toHaveBeenCalledWith("/users/me/config", body);
  });

  it("putFcmToken(body) → PUT /users/me/fcm-token (바디 전달)", () => {
    const body = { fcmToken: "tok", platform: "web" as const };
    putFcmToken(body);
    expect(put).toHaveBeenCalledWith("/users/me/fcm-token", body);
  });

  it("deleteFcmToken(body) → DELETE /users/me/fcm-token (바디 전달)", () => {
    deleteFcmToken({ fcmToken: "tok" });
    expect(del).toHaveBeenCalledWith("/users/me/fcm-token", {
      fcmToken: "tok",
    });
  });
});

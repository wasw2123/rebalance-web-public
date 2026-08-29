/**
 * 사용자 API — `lib/api/client`의 api 래퍼 위에 /users 엔드포인트를 얇게 감싼다.
 * 프로필 수정·설정(테마/통화 등) 등 Phase 6 엔드포인트도 여기에 추가한다.
 */
import { api } from "@/lib/api/client";
import type {
  UserResponse,
  UpdateUserRequest,
  UserConfigResponse,
  UpdateUserConfigRequest,
  UpdateFcmTokenRequest,
  DeleteFcmTokenRequest,
  MessageResponse,
} from "@/types/api";

/** 현재 로그인 사용자 프로필 조회 (GET /users/me) */
export function getCurrentUser(): Promise<UserResponse> {
  return api.get<UserResponse>("/users/me");
}

/** 프로필 부분 수정 (PATCH /users/me) — 표시이름 등. */
export function updateUser(body: UpdateUserRequest): Promise<UserResponse> {
  return api.patch<UserResponse>("/users/me", body);
}

/** 사용자 설정 조회 (GET /users/me/config) — 푸시·Quiet hours·테마·통화 등 */
export function getUserConfig(): Promise<UserConfigResponse> {
  return api.get<UserConfigResponse>("/users/me/config");
}

/** 사용자 설정 부분 수정 (PATCH /users/me/config). */
export function updateUserConfig(
  body: UpdateUserConfigRequest,
): Promise<UserConfigResponse> {
  return api.patch<UserConfigResponse>("/users/me/config", body);
}

/** FCM 토큰 등록/갱신 (PUT /users/me/fcm-token). */
export function putFcmToken(
  body: UpdateFcmTokenRequest,
): Promise<MessageResponse> {
  return api.put<MessageResponse>("/users/me/fcm-token", body);
}

/** FCM 토큰 삭제 (DELETE /users/me/fcm-token, 바디에 토큰). */
export function deleteFcmToken(
  body: DeleteFcmTokenRequest,
): Promise<MessageResponse> {
  return api.delete<MessageResponse>("/users/me/fcm-token", body);
}

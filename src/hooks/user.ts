"use client";

/**
 * 사용자 프로필 React Query 훅 (Phase 6) — 표시이름 등 PATCH /users/me.
 * 성공 시 authStore의 user를 서버 응답으로 교체해 헤더 등 전역 표시를 갱신한다.
 */
import { useMutation } from "@tanstack/react-query";

import { updateUser } from "@/lib/api/users";
import { useAuthStore } from "@/stores/authStore";
import type { UpdateUserRequest } from "@/types/api";

/** 프로필 수정 → 성공 시 authStore.user 갱신. */
export function useUpdateUser() {
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: (body: UpdateUserRequest) => updateUser(body),
    onSuccess: (user) => setUser(user),
  });
}

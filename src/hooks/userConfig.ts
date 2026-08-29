"use client";

/**
 * 사용자 설정 React Query 훅 — 푸시·Quiet hours 등(GET/PATCH /users/me/config).
 * 수정 성공 시 설정 캐시를 서버 응답으로 교체한다.
 */
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import * as usersApi from "@/lib/api/users";
import { queryKeys } from "./queryKeys";
import type { UpdateUserConfigRequest, UserConfigResponse } from "@/types/api";

/** 사용자 설정 조회. */
export function useUserConfig() {
  return useQuery({
    queryKey: queryKeys.userConfig,
    queryFn: usersApi.getUserConfig,
  });
}

/** 사용자 설정 부분 수정 → 성공 시 캐시를 응답으로 교체. */
export function useUpdateUserConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateUserConfigRequest) =>
      usersApi.updateUserConfig(body),
    onSuccess: (data: UserConfigResponse) =>
      qc.setQueryData(queryKeys.userConfig, data),
  });
}

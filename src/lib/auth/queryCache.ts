/**
 * 로그아웃 시 React Query 캐시 정리 배선.
 *
 * SPA에서 QueryClient는 앱 시작 시 1회 생성되어 탭 수명 내내 살아있다. 로그아웃→로그인은
 * 풀 리로드 없이 클라이언트 라우팅으로만 일어나므로, 캐시를 비우지 않으면 다른 계정으로
 * 로그인했을 때 이전 사용자의 데이터(포트폴리오·알림 등)가 그대로 노출된다.
 *
 * 모든 로그아웃 경로(로그아웃 버튼·전체 로그아웃·회원탈퇴·refresh 실패 강제 로그아웃)는
 * 결국 `isAuthenticated: true → false` 전이로 수렴하므로, 단일 구독 한 곳에서 정리하면
 * 호출부마다 흩뿌릴 필요가 없고 누락도 없다.
 */
import type { QueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/authStore";

/**
 * authStore를 구독해 로그아웃 전이(인증 true→false)에서 query 캐시를 비운다.
 * 로그인(false→true) 전이에는 새 사용자의 캐시를 보존한다.
 * @returns 구독 해제 함수
 */
export function clearQueryCacheOnLogout(queryClient: QueryClient): () => void {
  return useAuthStore.subscribe((state, prev) => {
    if (prev.isAuthenticated && !state.isAuthenticated) {
      queryClient.clear();
    }
  });
}

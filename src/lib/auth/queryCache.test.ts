import { describe, it, expect, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/stores/authStore";
import { clearQueryCacheOnLogout } from "@/lib/auth/queryCache";

beforeEach(() => {
  useAuthStore.setState({ isAuthenticated: true });
});

describe("clearQueryCacheOnLogout", () => {
  it("로그아웃(인증 true→false) 전이 시 이전 사용자의 query 캐시를 비운다", () => {
    const qc = new QueryClient();
    qc.setQueryData(["notifications", "unread-count"], { unreadCount: 5 });
    const unsubscribe = clearQueryCacheOnLogout(qc);

    useAuthStore.setState({ isAuthenticated: false });

    expect(qc.getQueryData(["notifications", "unread-count"])).toBeUndefined();
    unsubscribe();
  });

  it("로그인(false→true) 전이에는 새 사용자의 캐시를 유지한다", () => {
    useAuthStore.setState({ isAuthenticated: false });
    const qc = new QueryClient();
    const unsubscribe = clearQueryCacheOnLogout(qc);
    qc.setQueryData(["portfolios", "list"], [{ id: "p1" }]);

    useAuthStore.setState({ isAuthenticated: true });

    expect(qc.getQueryData(["portfolios", "list"])).toEqual([{ id: "p1" }]);
    unsubscribe();
  });
});

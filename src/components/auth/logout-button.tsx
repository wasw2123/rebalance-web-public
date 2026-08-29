"use client";

import { useRouter } from "next/navigation";

import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";

/** 로그아웃 버튼 — 세션 정리 후 로그인 화면으로 이동한다. */
export function LogoutButton() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);

  const onClick = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <Button type="button" variant="ghost" size="sm" onClick={onClick}>
      로그아웃
    </Button>
  );
}

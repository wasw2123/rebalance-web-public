"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const THEME_OPTIONS = [
  { value: "light", label: "라이트" },
  { value: "dark", label: "다크" },
  { value: "system", label: "시스템" },
] as const;

/**
 * 테마 선택 토글 — next-themes로 즉시 전환한다.
 * onChange로 선택값을 부모에 알려 서버(theme)에도 영속할 수 있게 한다(기기 간 동기화).
 * next-themes의 theme는 마운트 전 undefined라, 하이드레이션 불일치를 막기 위해
 * 마운트 후에만 실제 값을 반영한다.
 */
export function ThemeToggle({
  onChange,
}: {
  onChange?: (theme: string) => void;
}) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const handle = (value: string) => {
    setTheme(value);
    onChange?.(value);
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor="theme-select">테마</Label>
      <Select
        id="theme-select"
        value={mounted ? (theme ?? "system") : "system"}
        onChange={(e) => handle(e.target.value)}
        className="w-40"
      >
        {THEME_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

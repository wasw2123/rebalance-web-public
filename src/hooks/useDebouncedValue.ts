"use client";

import { useEffect, useState } from "react";

/** 값이 delayMs 동안 멈춘 뒤에야 갱신된 값을 반환한다(검색 입력 디바운스용). */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
}

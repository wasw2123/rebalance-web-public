/**
 * Vitest 전역 setup.
 * - @testing-library/jest-dom/vitest: `toBeInTheDocument` 등 DOM 매처를 expect에 등록
 *   (이 import가 vitest의 expect 타입까지 augment하므로 테스트에서 별도 선언 불필요).
 * - afterEach cleanup: 각 테스트 후 렌더된 DOM을 정리해 테스트 간 누수를 막는다.
 */
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();

  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => [...entries.keys()][index] ?? null,
    removeItem: (key) => entries.delete(key),
    setItem: (key, value) => entries.set(key, String(value)),
  };
}

// Node.js 24의 실험적 Web Storage 전역이 jsdom보다 먼저 노출될 수 있다.
// 테스트에서는 실행 위치와 Node 옵션에 영향받지 않는 저장소를 명시한다.
Object.defineProperties(globalThis, {
  localStorage: {
    configurable: true,
    value: createMemoryStorage(),
  },
  sessionStorage: {
    configurable: true,
    value: createMemoryStorage(),
  },
});

afterEach(() => {
  cleanup();
});

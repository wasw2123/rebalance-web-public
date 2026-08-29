import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

/**
 * Vitest 설정 (Next.js 16 공식 가이드 기준 + Vite 네이티브 경로 해석).
 * - resolve.tsconfigPaths: tsconfig의 `@/*` → `src/*` 별칭을 테스트에서도 해석
 *   (Vite가 네이티브 지원하므로 vite-tsconfig-paths 플러그인 불필요).
 * - react(): JSX/React 컴포넌트 렌더 지원.
 * - environment "jsdom": 브라우저 DOM 시뮬레이션 (Testing Library 렌더용).
 * - setupFiles: jest-dom 매처 등록 + 테스트 간 cleanup.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // Next.js 빌드 산출물/의존성은 테스트 수집에서 제외
    exclude: ["node_modules", ".next", "dist", ".opencode"],
  },
});

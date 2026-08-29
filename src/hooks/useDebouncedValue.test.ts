import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useDebouncedValue } from "./useDebouncedValue";

afterEach(() => vi.useRealTimers());

describe("useDebouncedValue", () => {
  it("delay 경과 후에만 값이 갱신된다", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ v }) => useDebouncedValue(v, 300),
      { initialProps: { v: "a" } },
    );
    expect(result.current).toBe("a");

    rerender({ v: "ab" });
    expect(result.current).toBe("a"); // 아직 갱신 전

    act(() => vi.advanceTimersByTime(300));
    expect(result.current).toBe("ab");
  });
});

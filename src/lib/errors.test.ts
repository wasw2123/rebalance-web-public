import { describe, it, expect } from "vitest";
import { ApiError } from "@/lib/api/client";
import {
  getErrorMessage,
  getErrorCode,
  AUTH_ERROR_CODES,
  PORTFOLIO_ERROR_CODES,
  ASSET_ERROR_CODES,
  GENERAL_ERROR_CODES,
} from "./errors";

describe("getErrorMessage", () => {
  it("매핑된 코드는 백엔드 원본 메시지를 큐레이션 메시지로 덮어쓴다", () => {
    const err = new ApiError(401, "AUTH_INVALID_CREDENTIALS", "raw backend");
    const msg = getErrorMessage(err);
    expect(msg).not.toBe("raw backend");
    expect(msg.length).toBeGreaterThan(0);
  });

  it("미매핑 코드는 백엔드 메시지로 폴백한다", () => {
    const err = new ApiError(400, "SOME_UNMAPPED_CODE", "백엔드 메시지");
    expect(getErrorMessage(err)).toBe("백엔드 메시지");
  });

  it("미매핑 + 빈 메시지는 기본 메시지를 반환한다", () => {
    const err = new ApiError(500, "SOME_UNMAPPED_CODE", "");
    expect(getErrorMessage(err).length).toBeGreaterThan(0);
  });

  it("ApiError가 아니면 기본 메시지를 반환한다", () => {
    expect(getErrorMessage(new Error("boom")).length).toBeGreaterThan(0);
    expect(getErrorMessage("문자열").length).toBeGreaterThan(0);
    expect(getErrorMessage(null).length).toBeGreaterThan(0);
  });

  it("주요 인증 코드가 모두 매핑되어 있다", () => {
    for (const code of Object.values(AUTH_ERROR_CODES)) {
      const err = new ApiError(400, code, "raw");
      expect(getErrorMessage(err)).not.toBe("raw");
    }
  });

  it("포트폴리오·종목·일반 코드가 모두 매핑되어 있다", () => {
    const codes = [
      ...Object.values(PORTFOLIO_ERROR_CODES),
      ...Object.values(ASSET_ERROR_CODES),
      ...Object.values(GENERAL_ERROR_CODES),
    ];
    for (const code of codes) {
      const err = new ApiError(400, code, "raw");
      expect(getErrorMessage(err)).not.toBe("raw");
    }
  });

  it("가격 조회 실패(ASSET_PRICE_UNAVAILABLE)는 재시도 안내 문구를 준다", () => {
    const err = new ApiError(502, ASSET_ERROR_CODES.PRICE_UNAVAILABLE, "raw");
    expect(getErrorMessage(err)).toContain("가격");
  });
});

describe("getErrorCode", () => {
  it("ApiError면 code를 반환한다", () => {
    expect(getErrorCode(new ApiError(401, "AUTH_ACCOUNT_LOCKED", "x"))).toBe(
      "AUTH_ACCOUNT_LOCKED",
    );
  });
  it("ApiError가 아니면 null을 반환한다", () => {
    expect(getErrorCode(new Error("x"))).toBeNull();
    expect(getErrorCode(undefined)).toBeNull();
  });
});

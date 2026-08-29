import { describe, it, expect } from "vitest";
import {
  toNumber,
  formatMoney,
  formatAmountInput,
  formatRelativeTime,
  toTimeInput,
} from "./format";

describe("toNumber", () => {
  it("number는 그대로, 문자열은 변환, null/빈값/NaN은 0", () => {
    expect(toNumber(1500)).toBe(1500);
    expect(toNumber("2500.5")).toBe(2500.5);
    expect(toNumber(null)).toBe(0);
    expect(toNumber("")).toBe(0);
    expect(toNumber("abc")).toBe(0);
  });
});

describe("formatMoney", () => {
  it("KRW는 소수 없이 통화 기호 포함", () => {
    const s = formatMoney(1000000, "KRW");
    expect(s).toContain("1,000,000");
    expect(s).not.toContain(".00");
  });

  it("USD는 소수 2자리", () => {
    expect(formatMoney(1234.5, "USD")).toContain("1,234.50");
  });

  it("문자열 금액도 처리", () => {
    expect(formatMoney("5000", "KRW")).toContain("5,000");
  });
});

describe("formatAmountInput (입력창 천단위 구분)", () => {
  it("정수에 천단위 콤마를 넣는다", () => {
    expect(formatAmountInput("1000000")).toBe("1,000,000");
  });

  it("이미 콤마가 있어도 다시 정리한다", () => {
    expect(formatAmountInput("1,000,000")).toBe("1,000,000");
  });

  it("소수부를 보존한다(USD 센트 등)", () => {
    expect(formatAmountInput("1234.5")).toBe("1,234.5");
  });

  it("타이핑 중의 끝 소수점을 보존한다", () => {
    expect(formatAmountInput("1000.")).toBe("1,000.");
  });

  it("숫자가 없으면 빈 문자열", () => {
    expect(formatAmountInput("")).toBe("");
    expect(formatAmountInput("abc")).toBe("");
  });
});

describe("formatRelativeTime", () => {
  const now = new Date("2026-06-10T12:00:00Z").getTime();

  it("1분 미만은 '방금'", () => {
    expect(formatRelativeTime("2026-06-10T11:59:30Z", now)).toBe("방금");
  });

  it("분 단위", () => {
    expect(formatRelativeTime("2026-06-10T11:45:00Z", now)).toBe("15분 전");
  });

  it("시간 단위", () => {
    expect(formatRelativeTime("2026-06-10T09:00:00Z", now)).toBe("3시간 전");
  });

  it("일 단위", () => {
    expect(formatRelativeTime("2026-06-08T12:00:00Z", now)).toBe("2일 전");
  });

  it("7일 이상은 날짜로 표기한다", () => {
    expect(formatRelativeTime("2026-05-01T12:00:00Z", now)).toMatch(
      /2026/,
    );
  });
});

describe("toTimeInput (HH:MM:SS → input용 HH:MM)", () => {
  it("초를 잘라 HH:MM으로 만든다", () => {
    expect(toTimeInput("22:00:00")).toBe("22:00");
  });

  it("null이면 빈 문자열", () => {
    expect(toTimeInput(null)).toBe("");
  });
});

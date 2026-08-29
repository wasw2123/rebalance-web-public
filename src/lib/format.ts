import type { Currency, Money } from "@/types/api";

/** NUMERIC(number|string|null)을 숫자로 강제. null/빈값은 0. */
export function toNumber(value: Money | null | undefined): number {
  if (value == null || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isNaN(n) ? 0 : n;
}

/**
 * 금액 입력창용 천단위 구분 포맷. type=number는 콤마를 못 넣어 type=text와 함께 쓴다.
 * 정수부에만 콤마를 넣고, 타이핑 중의 소수부(끝 소수점 포함)는 그대로 보존한다.
 * 숫자가 하나도 없으면 빈 문자열.
 */
export function formatAmountInput(raw: string): string {
  const cleaned = raw.replace(/[^\d.]/g, "");
  if (cleaned === "") return "";
  const dot = cleaned.indexOf(".");
  if (dot === -1) return Number(cleaned).toLocaleString("en-US");
  const intDigits = cleaned.slice(0, dot);
  const fracDigits = cleaned.slice(dot + 1).replace(/\./g, "");
  const groupedInt =
    intDigits === "" ? "0" : Number(intDigits).toLocaleString("en-US");
  return `${groupedInt}.${fracDigits}`;
}

/**
 * 알림 등에 쓰는 상대 시간 표기. 1분 미만 '방금', 분/시간/일 단위, 7일 이상은 날짜.
 * now를 주입할 수 있어 테스트가 결정적이다(기본 현재 시각).
 */
export function formatRelativeTime(iso: string, now = Date.now()): string {
  const diffSec = Math.floor((now - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return "방금";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}일 전`;
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

/** 비중 % 표기 (필요할 때만 소수점 표시). */
export function pct(value: Money): string {
  const formatted = Number(toNumber(value).toFixed(2)).toString();
  return `${formatted}%`;
}

/** 부호 포함 비중 % 표기 (필요할 때만 소수점 표시, 양수에 +, 0은 부호 없음). */
export function signedPct(value: Money): string {
  const n = toNumber(value);
  const formatted = Number(n.toFixed(2)).toString();
  return `${n > 0 ? "+" : ""}${formatted}%`;
}

/** 괴리(절댓값)가 임계치를 초과하는지. null/빈값(→0)은 미초과로 처리. */
export function isExceeded(
  deviationPct: Money | null | undefined,
  threshold: number,
): boolean {
  return Math.abs(toNumber(deviationPct)) > threshold;
}

/** 시간 직렬화("HH:MM:SS"|null)를 `<input type="time">`용 "HH:MM"|""로 변환. */
export function toTimeInput(value: string | null): string {
  return value ? value.slice(0, 5) : "";
}

/** 통화 형식 문자열. KRW는 소수 없음, USD는 2자리. */
export function formatMoney(
  value: Money | null | undefined,
  currency: Currency,
): string {
  return new Intl.NumberFormat(currency === "KRW" ? "ko-KR" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "KRW" ? 0 : 2,
  }).format(toNumber(value));
}

/**
 * 종목 이름 표시 로직: nameKo ?? nameEn ?? ticker
 * (한국어 번역 중이거나 영어 원문 우선 표시를 대비한 다국어 지원)
 */
export function getDisplayName(item: {
  nameKo?: string | null;
  nameEn?: string | null;
  ticker: string;
}): string {
  if (item.nameKo) return item.nameKo;
  if (item.nameEn) return item.nameEn;
  return item.ticker;
}


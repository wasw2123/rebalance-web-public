/**
 * 백엔드 API 타입 정의 — `docs/backend/openapi.json` 기반.
 *
 * ⚠️ 백엔드는 Pydantic CamelModel(alias_generator=to_camel)을 사용하므로
 * 요청·응답의 모든 필드가 **camelCase**다. (DB 컬럼은 snake_case이나 와이어 포맷은 camelCase)
 *
 * Phase 1에서는 기반(에러/인증/유저/헬스) 타입만 정의하고,
 * 포트폴리오·종목·알림 등 도메인 타입은 각 Phase에서 이 파일에 확장한다.
 */

/* ── 공통: 에러 봉투 ───────────────────────────────────────── */

/** 에러 응답 본문 형태: `{ error: { code, message, details? } }` */
export interface ErrorDetail {
  /** 머신 판별용 에러 코드 (예: AUTH_INVALID_CREDENTIALS) */
  code: string;
  /** 사람이 읽는 메시지 */
  message: string;
  /** 추가 컨텍스트 (필드 검증 오류 목록 등). 없을 수 있음 */
  details?: unknown[] | null;
}

export interface ErrorResponse {
  error: ErrorDetail;
}

/* ── 인증 / 토큰 ───────────────────────────────────────────── */

/** 로그인·갱신·소셜로그인 성공 시 반환되는 토큰 묶음 */
export interface TokenResponse {
  accessToken: string;
  /** HttpOnly 쿠키(__Secure-refresh_token)로 발급되므로 응답 바디에는 항상 null */
  refreshToken: string | null;
  /** 항상 "Bearer" (API_RESPONSE_CONTRACT 기준 — 응답에 항상 포함) */
  tokenType: string;
  /** accessToken 만료까지 남은 초 (= 900) */
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  /** 8~72자, 대/소/숫자/특수 중 2종류 이상 */
  password: string;
  displayName?: string;
  /** 필수 동의 (false면 가입 차단) */
  agreedTerms: boolean;
  agreedPrivacy: boolean;
  agreedMarketing?: boolean;
}

/** 이메일 인증: 메일로 받은 1회용 토큰 제출 */
export interface VerifyEmailRequest {
  token: string;
}

/** 비밀번호 찾기: 재설정 코드 발송 요청 (이메일 열거 방지로 응답은 항상 동일) */
export interface ForgotPasswordRequest {
  email: string;
}

/** 비밀번호 재설정: 메일 토큰 + 새 비밀번호 */
export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
}

/** 비밀번호 변경 (로그인 상태, Phase 6) */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** 프론트에서 노출하는 소셜 제공자 (Apple 제외) */
export type SocialProvider = "google" | "kakao";

/**
 * 소셜 로그인/가입: provider SDK 토큰을 idToken에 담아 전달.
 * (카카오는 access token, google은 id_token이지만 필드명은 idToken으로 공통)
 * 신규 가입 시 동의 플래그 필수, 기존 계정 재로그인 시 무시됨.
 */
export interface SocialLoginRequest {
  provider: SocialProvider;
  idToken?: string;
  code?: string;
  agreedTerms: boolean;
  agreedPrivacy: boolean;
  agreedMarketing?: boolean;
}

/**
 * 회원탈퇴 신청 (Phase 6, 로그인 상태). 재인증 수단은 가입 방식에 따라 하나만 보낸다:
 * local은 password, social은 provider SDK 토큰(providerToken).
 */
export interface DeleteAccountRequest {
  password?: string;
  providerToken?: string;
}

/** 계정 복구 1단계 (Phase 6, 비로그인). local은 이메일로 6자리 코드를 받는다. */
export interface RecoverRequest {
  email: string;
}

/**
 * 계정 복구 2단계 (Phase 6, 비로그인). local은 email+code, social은 email+providerToken.
 * 성공 시 TokenResponse를 발급해 로그인 상태로 복원한다.
 */
export interface RecoverConfirmRequest {
  email: string;
  code?: string;
  providerToken?: string;
}

/* ── 사용자 ────────────────────────────────────────────────── */

/** 가입 방식. 백엔드 enum: local/google/apple/kakao (프론트는 google/kakao만 노출) */
export type AuthProvider = "local" | "google" | "apple" | "kakao";

export interface UserResponse {
  /** UUID v7 (string) */
  id: string;
  email: string;
  displayName: string;
  authProvider: AuthProvider;
  /** 이메일 인증 여부 */
  isVerified: boolean;
  /** ISO 8601 date-time */
  createdAt: string;
}

/** 프로필 부분 수정 (Phase 6, PATCH /users/me). displayName은 1~50자. */
export interface UpdateUserRequest {
  displayName?: string;
}

/** 토큰 없이 메시지만 반환하는 엔드포인트(verify-email, logout, forgot-password 등) */
export interface MessageResponse {
  message: string;
}

/* ── 포트폴리오 / 종목 (Phase 3) ──────────────────────────────

   금액 필드는 백엔드 NUMERIC을 직렬화하므로 number 또는 문자열로 올 수 있다.
   UI에서 Number()로 강제 변환해 사용한다(소수 정밀도 표시가 필요하면 문자열 유지). */

/** 통화 (백엔드 Currency enum) */
export type Currency = "KRW" | "USD";
/** 시장 (백엔드 Market enum) */
export type Market = "KOSPI" | "KOSDAQ" | "NYSE" | "NASDAQ";
/** 종목 유형 (백엔드 asset_type) */
export type AssetType = "stock" | "etf";
/** NUMERIC 직렬화 — number 또는 문자열 */
export type Money = number | string;

/** 종목 요약 (검색 결과·보유 종목 참조) */
export interface AssetBrief {
  id: number;
  ticker: string;
  nameKo: string;
  nameEn: string;
  currency: Currency;
  market: Market;
  assetType: AssetType;
}

/** 종목 가격 정보 */
export interface AssetPriceInfo {
  price: Money;
  prevClose: Money;
  change: Money;
  changePct: number;
  fetchedAt: string;
}

/** 종목 상세 (lookup·상세 조회) = AssetBrief + 가격 */
export interface AssetDetailResponse extends AssetBrief {
  price: AssetPriceInfo | null;
}

/**
 * 종목 검색 응답 봉투.
 * ⚠️ openapi 응답 스키마가 비어 있어 표준 FastAPI page/size 형태로 가정함 — 실연동 시 검증 필요.
 */
export interface AssetSearchResponse {
  items: AssetBrief[];
  page: number;
  size: number;
  total: number;
}

/** 보유 종목 (포트폴리오 상세에 포함) */
export interface HoldingBrief {
  id: number;
  /** 화면 표시 순서 (0-기반). 서버가 displayOrder 순으로 정렬해 내려준다. */
  displayOrder: number;
  assetId: number;
  ticker: string;
  nameKo: string;
  nameEn: string | null;
  currency: Currency;
  quantity: number;
  /** 목표 가중치 (0.5 또는 정수, 0.5~20) */
  weight: number;
  /** 목표 절대 비중 (0~100) */
  absTargetPct: number;
  /** true면 리밸런싱 계산·가이드 제외 (NAV에는 포함) */
  isLongTerm: boolean;
  currentPrice: Money | null;
  currentValue: Money | null;
  priceFetchedAt: string | null;
}

/** 포트폴리오 요약 (목록용 — holdings 미포함) */
export interface PortfolioSummary {
  /** UUID v7 */
  id: string;
  name: string;
  currency: Currency;
  /** 목표 주식 비중 (0~100) */
  stockRatio: number;
  cashBalance: Money;
  /** 괴리 임계치 % (1~20) */
  deviationThreshold: number;
  /** 괴리(리밸런싱) 알림 on/off. false면 이 포트폴리오 괴리 알림이 생성·푸시되지 않음. 기본 true. */
  deviationAlertEnabled: boolean;
  holdingsCount: number;
  totalValue: Money;
  createdAt: string;
  updatedAt: string;
}

/** 포트폴리오 상세 (holdings 포함) */
export interface PortfolioDetailResponse {
  id: string;
  name: string;
  currency: Currency;
  stockRatio: number;
  cashBalance: Money;
  deviationThreshold: number;
  /** 괴리(리밸런싱) 알림 on/off. 기본 true. */
  deviationAlertEnabled: boolean;
  holdings: HoldingBrief[];
  totalStockValue: Money;
  totalValue: Money;
  createdAt: string;
  updatedAt: string;
  weightMode?: "relative" | "absolute";
  cashWeight?: number;
}

/** 포트폴리오 생성 (통화별 1개 제약은 서비스 레이어가 강제) */
export interface CreatePortfolioRequest {
  name: string;
  currency: Currency;
  stockRatio: number;
  cashBalance: Money;
  deviationThreshold?: number;
  /** 미전송 시 백엔드 기본 true */
  deviationAlertEnabled?: boolean;
}

/** 포트폴리오 수정 (모두 optional, last-write-wins) */
export interface UpdatePortfolioRequest {
  name?: string;
  stockRatio?: number;
  cashBalance?: Money;
  deviationThreshold?: number;
  deviationAlertEnabled?: boolean;
  weightMode?: "relative" | "absolute";
  cashWeight?: number;
}

/** 보유 종목 추가 */
export interface AddHoldingRequest {
  assetId: number;
  /** > 0 */
  quantity: number;
  /** 1~20 정수 (또는 0.5) */
  weight: number;
  /** 절대 비중 모드 목표 % (기본값 0) */
  absTargetPct?: number;
  isLongTerm?: boolean;
}

/** 보유 종목 수정 (모두 optional) */
export interface UpdateHoldingRequest {
  quantity?: number;
  weight?: number;
  absTargetPct?: number;
  isLongTerm?: boolean;
}

/* ── 리밸런싱 / 시뮬레이션 (Phase 4) ──────────────────────────

   응답 출처: docs/backend/ARCHITECTURE.md(`/status`·`/simulate`). openapi 스키마가
   비어 있어(CamelModel @model_serializer) 와이어 포맷은 camelCase로 손수 정의한다.
   비율(%)은 number, 금액은 Money(number|string). 장기보유 종목은 /status holdings에
   포함되지만 target/actual/deviation·action 계열이 모두 null로 온다. */

/** 매매 가이드 액션 (백엔드 RebalanceAction enum) */
export type RebalanceAction = "BUY" | "SELL" | "HOLD";

/** 종목별 괴리율·매매 가이드 (PortfolioStatus.holdings 요소) */
export interface HoldingStatus {
  holdingId: number;
  assetId: number;
  ticker: string;
  nameKo: string;
  nameEn: string | null;
  quantity: number;
  /** 가격 미확정 시 null */
  currentPrice: Money | null;
  currentValue: Money | null;
  weight: number;
  /** 절대 비중 모드 시 목표 퍼센트 (0~100) */
  absTargetPct?: number;
  isLongTerm: boolean;
  /** isLongTerm=true면 아래 비중·액션 필드가 모두 null. 비율(%)은 Decimal 직렬화라 문자열로 올 수 있음(Money) */
  targetPct: Money | null;
  actualPct: Money | null;
  deviationPct: Money | null;
  action: RebalanceAction | null;
  /** 매수/매도 권장 수량 (HOLD면 0) */
  actionShares: number | null;
  actionValue: Money | null;
}

/** 괴리율 + 매매 가이드 (GET /portfolios/{id}/status) */
export interface PortfolioStatus {
  weightMode?: "relative" | "absolute";

  portfolioId: string;
  portfolioName: string;
  currency: Currency;
  /** NAV: 장기보유 포함 전체 평가액 + 현금 */
  totalValue: Money;
  /** 장기보유 제외 주식 평가액 (비율 비교 대상) */
  totalStockValue: Money;
  /** 장기보유 종목 평가액 (참고 표시) */
  totalLongTermValue: Money;
  cashBalance: Money;
  /** 비중은 모두 장기보유 제외 기준 (%). Decimal 직렬화라 문자열로 올 수 있음(Money) */
  targetStockRatio: Money;
  actualStockRatio: Money;
  stockDeviationPct: Money;
  targetCashRatio: Money;
  actualCashRatio: Money;
  cashDeviationPct: Money;
  /** 임계치 초과로 리밸런싱이 필요한지 */
  isRebalanceNeeded: boolean;
  /** 종목 중 최대 괴리율 (%) */
  maxDeviationPct: Money;
  /** 임계치 — 정수(SMALLINT)라 숫자로 옴 */
  deviationThreshold: number;
  /** 장기보유 종목도 포함, isLongTerm 플래그로 구분 */
  holdings: HoldingStatus[];
  priceFetchedAt: string | null;
  calculatedAt: string;
}

/** 추가 불입 시뮬레이션 요청 */
export interface SimulateRequest {
  /** 추가 투입 현금 (≥ 0) */
  additionalCash: Money;
  /** true면 전체 리밸런싱, false면 추가 현금만 배분 (기본 true) */
  fullRebalance?: boolean;
}

/**
 * 시뮬레이션 종목별 매매 액션 (SimulateResponse.holdings 요소).
 * ⚠️ openapi 스키마가 비어 있고 ARCHITECTURE는 래퍼만 나열해, HoldingStatus의 액션 필드를
 *    기준으로 정의함 — 실연동 시 필드명 검증 필요. 장기보유 종목은 시뮬레이션 대상에서 제외된다.
 */
export interface SimulateHoldingAction {
  holdingId: number;
  assetId: number;
  ticker: string;
  nameKo: string;
  action: RebalanceAction;
  actionShares: number;
  actionValue: Money;
}

/** 추가 불입 시뮬레이션 결과 (POST /portfolios/{id}/simulate) */
export interface SimulateResponse {
  portfolioId: string;
  currency: Currency;
  additionalCash: Money;
  currentTotalValue: Money;
  projectedTotalValue: Money;
  /** 예상 비중(%) — Decimal 직렬화라 문자열로 올 수 있음(Money) */
  projectedStockRatio: Money;
  projectedCashRatio: Money;
  holdings: SimulateHoldingAction[];
  totalBuyCost: Money;
  totalSellProceeds: Money;
  remainingCash: Money;
}

/* ── 헬스체크 ──────────────────────────────────────────────── */

/** GET /health — openapi 스키마가 비어 있어 status 기준으로 최소 정의 */
export interface HealthResponse {
  status: string;
  [key: string]: unknown;
}

/* ── 알림 (Phase 5) ────────────────────────────────────────── */

/** 알림 종류 (백엔드 NotificationType enum) */
export type NotificationType = "deviation_alert" | "system" | "info";

/** 딥링크 대상 종류 (백엔드 DeeplinkType enum) */
export type DeeplinkType = "portfolio" | "asset";

/**
 * 알림 한 건 (GET /notifications 항목, PATCH /{id}/read 응답).
 * deeplinkType+deeplinkId로 클릭 시 이동 대상을 결정한다(portfolio→상세, asset→없음).
 */
export interface NotificationItem {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  /** 부가 페이로드 (백엔드 dict, 없을 수 있음) */
  data?: Record<string, unknown> | null;
  deeplinkType?: DeeplinkType | null;
  deeplinkId?: string | null;
  isRead: boolean;
  createdAt: string;
}

/** 알림 목록 (커서 기반 페이지네이션) */
export interface NotificationListResponse {
  items: NotificationItem[];
  /** 다음 페이지 커서 (hasNext=false면 null) */
  nextCursor: string | null;
  hasNext: boolean;
}

/** 미읽음 알림 수 (GET /notifications/unread-count) */
export interface UnreadCountResponse {
  unreadCount: number;
}

/* ── 사용자 설정 / 웹 푸시 (Phase 5~6) ──────────────────────── */

/** 테마 (백엔드 Theme enum) — 토글 UI는 Phase 6 */
export type Theme = "light" | "dark" | "system";

/** 디바이스 플랫폼 (백엔드 DevicePlatform enum) — 웹 푸시는 "web" */
export type DevicePlatform = "ios" | "android" | "web";

/**
 * 사용자 설정 (GET /users/me/config).
 * quietHours는 time 직렬화라 "HH:MM:SS" 문자열로 온다(없으면 null).
 */
export interface UserConfigResponse {
  defaultCurrency: Currency;
  pushEnabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  theme: Theme;
  marketingAgreedAt: string | null;
}

/** 사용자 설정 부분 수정 (PATCH /users/me/config) — Phase 5는 push/quiet만 전송 */
export interface UpdateUserConfigRequest {
  defaultCurrency?: Currency;
  pushEnabled?: boolean;
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  theme?: Theme;
  agreedMarketing?: boolean;
}

/** FCM 토큰 등록/갱신 (PUT /users/me/fcm-token) */
export interface UpdateFcmTokenRequest {
  /** 최대 500자 */
  fcmToken: string;
  platform?: DevicePlatform;
}

/** FCM 토큰 삭제 (DELETE /users/me/fcm-token) */
export interface DeleteFcmTokenRequest {
  fcmToken: string;
}

/** 스냅샷 마커 내 종목 변경 사항 (HoldingDelta) */
export interface HoldingDelta {
  ticker: string;
  nameKo: string;
  nameEn: string | null;
  /** 매수: 양수, 매도: 음수 */
  quantityDelta: number;
  /** 체결 가격 (가격 정보 없으면 null) */
  price: number | null;
  /** 거래 대금 (매수는 양수, 매도는 음수로 반영) */
  valueDelta: number | null;
}

/** 포트폴리오 스냅샷 이력 (POST /snapshots/mark, GET /snapshots) */
export interface PortfolioSnapshotResponse {
  /** YYYY-MM-DD 형식 */
  snapshotDate: string;
  totalValue: number;
  /** 그래프에서 마커로 표시할지 여부 (holdingsDelta가 있으면 true) */
  isMarker: boolean;
  /** 전날 대비 보유 종목 변화 (없으면 null) */
  holdingsDelta: HoldingDelta[] | null;
}

export interface PortfolioHistoryMemoResponse {
  id: number;
  memoDate: string; // "YYYY-MM-DD"
  content: string;
  createdAt: string; // ISO datetime
  updatedAt: string;
}

export interface CreateMemoRequest {
  memoDate: string; // "YYYY-MM-DD"
  content: string;
}

export interface UpdateMemoRequest {
  content: string;
}

/* ── 종목 노트 (holding note) ─────────────────────────────────
   생성: POST /portfolios/{portfolioId}/holdings/{holdingId}/notes
   조회: GET /assets/{assetId}/notes, GET /users/me/notes
   수정: PATCH /notes/{noteId}
   삭제: DELETE /notes/{noteId} → 204                          */

/** 예측 방향 태그 */
export type HoldingNoteOutcome = "rise" | "fall" | "sideways";

/** 종목 노트 응답 (공통) */
export interface HoldingNoteResponse {
  id: number;
  /** 상장폐지 시 null */
  assetId: number | null;
  /** 생성 시점 스냅샷 — assetId=null 후에도 유지 */
  ticker: string;
  assetName: string;
  isDelisted: boolean;
  content: string;
  outcome: HoldingNoteOutcome | null;
  /** 소수점 8자리 문자열 (예: "68000.00000000"), 미입력 시 null */
  entryPrice: string | null;
  targetPrice: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 종목 노트 생성 요청 */
export interface CreateHoldingNoteRequest {
  /** 1~1000자 */
  content: string;
  outcome?: HoldingNoteOutcome | null;
  /** 문자열 숫자 (0 이상) */
  entryPrice?: string | null;
  targetPrice?: string | null;
}

/**
 * 종목 노트 수정 요청. 모든 필드 선택.
 * null을 명시적으로 보내면 해당 필드가 초기화되고, 생략하면 기존 값을 유지한다.
 */
export interface UpdateHoldingNoteRequest {
  content?: string;
  outcome?: HoldingNoteOutcome | null;
  entryPrice?: string | null;
  targetPrice?: string | null;
}

/** 종목 노트 목록 (커서 기반 페이지네이션) */
export interface HoldingNoteListResponse {
  items: HoldingNoteResponse[];
  hasMore: boolean;
  /** 다음 페이지 커서 (hasMore=false면 null) */
  nextCursor: number | null;
}

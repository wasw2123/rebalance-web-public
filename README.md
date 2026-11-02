[백엔드 Github 저장소 링크](https://github.com/wasw2123/rebalance-backend-public)

# Rebalance Web

> 목표 비중과 현재 보유 자산의 차이를 한눈에 확인하고, 실행 가능한 매수·매도 가이드를 관리하는 장기 투자자용 웹 클라이언트

## 프로젝트 개요

| 구분 | 내용 |
| --- | --- |
| 프로젝트 형태 | 개인 프런트엔드 프로젝트 |
| Framework | Next.js 16 App Router, React 19, TypeScript |
| UI | Tailwind CSS 4, Base UI, shadcn/ui, Lucide, Pretendard |
| 상태 관리 | TanStack Query, Zustand |
| 폼·검증 | React Hook Form, Zod |
| 외부 연동 | Rebalance REST API, Firebase Cloud Messaging, Google·Kakao 로그인 |
| 품질 | Vitest, Testing Library, ESLint, TypeScript |

## 해결하려는 문제

장기 투자자는 목표 비중을 정한 뒤에도 현재 상태와 실제 행동 사이의 간격을 직접 계산해야 합니다.

- 현재 주식과 현금 비중이 목표에서 얼마나 벗어났는가?
- 어떤 종목을 몇 주 사고팔아야 목표 비중에 가까워지는가?
- 장기 보유 종목을 매매 대상에서 제외하면서 전체 자산에는 포함할 수 있는가?
- 새 자금을 추가했을 때 포트폴리오가 어떻게 달라지는가?
- 앱을 계속 확인하지 않아도 리밸런싱 시점을 알 수 있는가?

Rebalance Web은 포트폴리오 설정부터 괴리율 확인, 매매 가이드 적용, 추가 불입 시뮬레이션과 알림까지 하나의 화면 흐름으로 연결합니다.

```text
포트폴리오와 목표 비중 설정
  → 보유 종목·현금·가격 현황 조회
  → 목표 비중과 실제 비중 비교
  → 매수·매도 가이드 확인
  → 필요한 종목만 선택해 보유 수량에 반영
  → 임계값 알림과 자산 기록 확인
```

## 핵심 기능

### 포트폴리오와 보유 종목

- 한국·미국 시장 포트폴리오 생성과 관리
- 상대 가중치와 절대 비중 모드 지원
- 주식·현금 목표 비중과 현재 비중 시각화
- 종목 검색, 수량·가중치 수정, 정렬과 삭제
- 장기 보유 종목, 편입 예정 종목, 추적 전용 종목 표현
- 포트폴리오 메모와 종목별 투자 노트 관리

### 리밸런싱 가이드

- 종목별 목표·실제 비중과 괴리율 표시
- `BUY`·`SELL`·`HOLD` 상태와 정수 주식 수량 안내
- 전체 또는 일부 종목을 선택해 매매 가이드를 보유 수량에 반영
- 추가 불입 금액에 따른 예상 주식·현금 비중과 매매 내역 미리보기
- 가격을 확인할 수 없는 종목과 장기 보유 종목의 명확한 분리

### 인증과 사용자 설정

- 이메일 가입·인증, 로그인, 비밀번호 재설정
- Google·Kakao 소셜 로그인
- Refresh Token 기반 세션 갱신과 보호 라우트 처리
- 탈퇴 신청과 유예기간 내 계정 복구
- 기본 통화, 테마와 프로필 설정

### 알림과 자산 기록

- 괴리율 알림 목록, 읽음 처리와 미읽음 배지
- FCM 웹 푸시 구독과 포그라운드 알림
- 푸시 허용 여부와 방해 금지 시간 설정
- 일간 자산 스냅샷 추이와 포트폴리오 메모 표시

## 핵심 설계

### 1. 계산 책임을 서버에 두고 클라이언트는 사용자 행동에 집중

괴리율과 매매 수량은 백엔드의 단일 계산 결과를 사용합니다. 웹에서는 같은 공식을 다시 구현하지 않고 API가 반환한 목표 비중, 실제 비중, 액션과 수량을 표시합니다.

```text
Rebalance API
  └─ targetWeight / actualWeight / deviationPct
  └─ action / actionShares / actionValue
                 ↓
TanStack Query cache
                 ↓
현황 시각화 / 시뮬레이션 / 선택 적용
```

이 경계는 Web과 Mobile이 같은 계산 결과를 공유하게 하고, 비즈니스 규칙 변경이 클라이언트별로 어긋나는 문제를 줄입니다.

### 2. 서버 상태와 인증 상태의 수명주기 분리

포트폴리오·종목·알림처럼 서버에서 관리하는 데이터는 TanStack Query가 조회, 캐시 무효화와 재요청을 담당합니다. 로그인 여부와 사용자 정보는 Zustand store로 관리하되, 실제 Access Token의 저장·갱신 책임은 별도 인증 모듈에 둡니다.

API 클라이언트는 토큰 공급자와 `401` 처리기를 주입받아 인증 모듈과의 순환 의존 없이 요청을 한 번 재시도합니다.

### 3. 전체 적용과 부분 적용을 같은 실행 계획으로 처리

백엔드가 반환한 매매 가이드에서 사용자가 제외한 종목을 걸러 변경 후 수량과 예상 현금을 한 번에 계산합니다. 전체 적용과 부분 적용이 동일한 실행 경로를 사용하므로 선택 상태에 따른 분기와 중복을 최소화했습니다.

```text
현재 보유 수량 + 서버 매매 가이드 - 사용자 제외 종목
  → 종목별 변경 후 수량
  → 매수·매도 금액을 반영한 예상 현금
  → 확인 후 일괄 업데이트
```

### 4. 금융 데이터를 위한 반응형·접근성 중심 UI

비중, 가격, 수량은 정렬이 쉬운 숫자 스타일로 표시하고 매수·매도·경고 상태는 색상과 텍스트를 함께 사용합니다. 모바일 단일 컬럼에서 데스크톱 사이드바까지 같은 정보 구조를 유지하며, 모달·입력·토글은 키보드와 스크린 리더 접근성을 고려한 공통 UI 컴포넌트를 사용합니다.

### 5. 기능 경계에 가까운 컴포넌트 테스트

페이지 전체보다 사용자가 실제로 조작하는 폼, 포트폴리오 행, 리밸런싱 가이드와 알림 단위에서 동작을 검증합니다. API와 브라우저 기능은 경계에서 모킹하고, 입력 검증·상태 전이·오류 표시·캐시 갱신을 테스트합니다.

## 시스템 구조

```text
Browser
  │
  ▼
Next.js App Router
  ├─ Auth pages
  ├─ Portfolio pages
  ├─ Notification pages
  └─ Settings pages
          │
          ▼
React feature components
  ├─ React Hook Form + Zod
  ├─ TanStack Query hooks
  └─ Zustand auth store
          │
          ▼
Typed API client
  │ Bearer token + HttpOnly refresh cookie
  ▼
Rebalance Backend API

Firebase Cloud Messaging
  └─ Service Worker + foreground listener
```

## 프로젝트 구조

```text
.
├── src/
│   ├── app/                 # App Router 페이지와 레이아웃
│   ├── components/
│   │   ├── auth/            # 로그인·로그아웃·소셜 인증 UI
│   │   ├── notifications/   # 알림 목록·설정·웹 푸시
│   │   ├── portfolio/       # 포트폴리오·종목·노트 UI
│   │   ├── rebalance/       # 비중 시각화와 시뮬레이션
│   │   ├── settings/        # 계정·프로필·환경 설정
│   │   └── ui/              # 공통 UI 컴포넌트
│   ├── hooks/               # TanStack Query 기반 도메인 훅
│   ├── lib/
│   │   ├── api/             # 타입 안전 REST API 모듈
│   │   ├── auth/            # 토큰·라우트 보호·로그인 후 이동
│   │   ├── notifications/   # FCM 구독 오케스트레이션
│   │   └── validations/     # Zod 입력 스키마
│   ├── stores/              # Zustand 인증 상태
│   ├── types/               # API request·response 타입
│   └── test/                # 공통 테스트 설정
├── public/                  # 정적 자산과 FCM Service Worker
├── package.json
└── vitest.config.mts
```

## 로컬 실행

### 요구 사항

- Node.js 20 이상
- npm
- 실행 중인 [Rebalance Backend](https://github.com/wasw2123/rebalance-backend-public)

### 환경변수 설정

```bash
cp .env.example .env.local
```

필수 환경변수:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
```

Google·Kakao 로그인과 Firebase 웹 푸시는 `.env.example`의 해당 공개 클라이언트 설정을 입력한 경우에만 활성화됩니다. 운영 비밀값은 이 저장소에 포함하지 않습니다.

### 개발 서버 실행

```bash
npm ci
npm run dev
```

브라우저에서 `http://localhost:3000`으로 접속합니다.

## 테스트와 품질

```bash
npm test
npm run lint
npx tsc --noEmit
npm run build
```

테스트는 다음 경계를 중심으로 구성했습니다.

- 인증 입력 검증과 토큰 갱신
- 포트폴리오 생성·수정과 보유 종목 관리
- 상대 가중치·절대 비중 모드 전환
- 리밸런싱 가이드 표시·선택 적용·추가 불입 시뮬레이션
- 알림 읽음 처리, 설정과 웹 푸시 구독
- 오류·로딩·빈 상태와 주요 사용자 상호작용

공개 스냅샷 기준 검증 결과는 다음과 같습니다.

- 테스트 파일: `61 passed`
- 단위·컴포넌트 테스트: `342 passed`, `8 skipped`
- ESLint: 오류·경고 없음
- TypeScript: 오류 없음
- npm audit: 취약점 없음

## 주요 구현 위치

| 주제 | 코드 |
| --- | --- |
| 포트폴리오 상세와 가이드 적용 | [`portfolio-detail.tsx`](src/components/portfolio/portfolio-detail.tsx) |
| 매매 가이드 실행 계획 | [`guide-plan.ts`](src/lib/guide-plan.ts) |
| 추가 불입 시뮬레이션 | [`simulate-form.tsx`](src/components/rebalance/simulate-form.tsx) |
| 종목 비중과 매매 상태 | [`holding-row.tsx`](src/components/portfolio/holding-row.tsx) |
| 인증 토큰 갱신 | [`token.ts`](src/lib/auth/token.ts) |
| API 요청 경계 | [`client.ts`](src/lib/api/client.ts) |
| 웹 푸시 구독 | [`push.ts`](src/lib/notifications/push.ts) |
| 알림 목록 | [`notification-list.tsx`](src/components/notifications/notification-list.tsx) |
| API 타입 | [`api.ts`](src/types/api.ts) |
| 테스트 | [`src/`](src/)의 `*.test.ts`, `*.test.tsx` |

## 공개 저장소 범위

이 저장소는 포트폴리오 검토를 위한 공개용 프런트엔드 스냅샷입니다.

포함한 항목:

- Next.js 애플리케이션 코드와 정적 자산
- 단위·컴포넌트 테스트
- 로컬 실행과 품질 검사용 설정
- 값이 비어 있는 환경변수 예시

제외한 항목:

- 운영 환경변수와 배포 설정
- 백엔드·모바일 내부 문서
- 개발 계획, 단계별 작업 기록과 에이전트 설정
- 비공개 저장소의 Git 이력

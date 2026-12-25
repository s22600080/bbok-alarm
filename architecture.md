# 뾱알림 (Bbok Alarm) — Architecture & Design

## 1. Visual Design System

기존 `s22600080/bbok-alarm` 저장소의 따뜻한 크림·라일락 감성과 모듈형 캐릭터 '뾱이(Ppyok)'의 정체성을 계승하면서, 모바일 한 손 조작과 고대비 가독성(WCAG AA 이상)을 충족하도록 정제했습니다.

- **Design Movement**: **Warm Tactile Companion UI** (부드러운 종이 질감의 크림 바탕 위에 말랑한 점토·스티커 감성의 캐릭터와 둥근 카드 레이어를 얹는 친근한 컴패니언 디자인)
- **Core Principles**:
  1. **비침습적 명확성 (Non-Intrusive Clarity)**: 알림 관리의 부담을 덜기 위해 한 화면에 하나의 핵심 행동(CTA)을 명확히 드러내고, 긴급·중요·일반·낮음 등급을 색과 배지로 즉시 구분합니다.
  2. **한 손 엄지 접근성 (Thumb-First Ergonomics)**: 375px 폭의 좁은 스마트폰에서도 모든 확인·나중에·완료 버튼이 절대 잘리거나 숨겨지지 않도록 최소 48dp 터치 영역과 균등 분할 레이아웃을 유지합니다.
  3. **고대비 따뜻한 가독성 (Warm High-Contrast)**: 기존 웹 시안에서 지적된 낮은 보조 텍스트 대비(2.4~3.5:1)를 개선해, 크림 바탕(`#FBF7F0`) 위의 모든 본문·보조 텍스트가 4.5:1 이상의 명도 대비를 확보합니다.
  4. **설정의 즉각적 실효성 (Honest Interactive Controls)**: 방해금지, 집중 보류, 민감 알림 가리기, 미리보기 숨김, 금융 앱 숨김 스위치가 UI와 전달 엔진에 즉시 반영됩니다.
- **Color Philosophy**:
  - 차가운 시스템 블루나 무채색 대신, 알림 피로를 누그러뜨리는 **따뜻한 크림(`#FBF7F0`)**을 캔버스로 삼고, 캐릭터의 다정함과 주목도를 동시에 담은 **딥 라일락 바이올렛(`#6E4FD0`)**을 브랜드 포인트로 사용합니다.
  - 다크 모드에서는 눈부심을 줄이는 **딥 플럼 나이트(`#17131D`)** 바탕과 **플럼 카드(`#231D2C`)** 위에 밝은 라벤더(`#CBBBFF`) 포인트를 배치합니다.
  - **Signature Brand Color**: `#6E4FD0` (뾱 바이올렛 — 알림을 놓치지 않게 부드럽게 말을 거는 고유 브랜드 컬러)
- **Layout Paradigm**:
  - 상단에 캐릭터 상태와 오늘의 요약을 담은 **컴패니언 스테이지 카드**를 두고, 아래로 리마인더·인박스 카드가 자연스럽게 흐르는 세로 내러티브 레이아웃(Portrait Story Stack)을 사용합니다.
  - 체험 모드에서는 실제 스마트폰 배경 시나리오(홈/메신저/영상/게임/금융 앱) 위에 드래그 가능한 플로팅 캐릭터 오버레이와 접이식 알림 패널을 겹치는 **레이어드 스테이지** 구조를 제공합니다.
- **Signature Elements**:
  1. **모듈형 SVG 뾱이 렌더러**: 8종 몸체, 12종 눈, 8종 입, 12종 머리 장식, 7종 목 장식, 4종 날개, 6종 이펙트, 자유 배치 스티커를 실시간으로 조합해 표정과 상태에 따라 살아 움직입니다.
  2. **뾱(Pop) 말풍선 & 판단 배지**: 캐릭터가 왜 지금 등장했는지 혹은 왜 보류했는지를 짧은 한국어 대사와 판단 이유 배지로 투명하게 보여줍니다.
  3. **등급별 필(Pill) & 3버튼 액션 바**: 모든 인박스 카드 하단에 `열기 / 나중에 / 완료`를 일정한 비율로 배치해 빠른 트리아지를 돕습니다.
- **Interaction Philosophy**:
  - 캐릭터를 톡 누르면 반응 대사와 햅틱(네이티브) 피드백이 나오고, 오버레이에서는 드래그해 원하는 자리에 두면 마지막 좌표를 DB에 기억합니다.
  - 파괴적 동작(전체 삭제 등)은 웹/네이티브 모두에서 확실히 동작하는 전용 확인 모달을 사용합니다.
- **Animation**:
  - **뾱 팝인 (Overshoot Spring)**: 캐릭터 등장 시 `scale 0.3 → 1.06 → 1.0`의 탄성 스프링 애니메이션으로 '뾱!' 튀어나오는 촉감을 표현합니다.
  - **부드러운 부유 (Gentle Float)**: 대기·평온 상태에서는 미세한 상하 호흡 모션으로 생동감을 주되, 방해금지 수면 상태에서는 움직임을 멈춰 차분함을 유지합니다.
- **Typography System**:
  - 시스템 산세리프(iOS SF Pro / Android Noto Sans KR / Web Pretendard·Apple SD Gothic Neo 폴백)를 기반으로 `24px Bold` 히어로 헤드라인, `17px Bold` 섹션 타이틀, `15px SemiBold` 알림 제목, `14px Regular` 본문, `12px Medium` 메타·배지 계층을 구성합니다.
- **Brand Essence**:
  - *“놓친 알림을 방해되지 않는 틈새 순간에 다정하게 다시 챙겨주는 나만의 캐릭터 리마인더”* — **다정한, 눈치 빠른, 정돈된**
- **Brand Voice**:
  - 친근한 해요체·반말 톤 선택(다정한 친구 / 차분한 비서 / 활기찬 응원가 / 간결한 미니멀)을 지원하며 기계적인 문구를 피합니다.
  - 예시 1: *"방금 잠깐 틈이 났네요! 놓친 중요 알림 2개만 같이 볼까요?"*
  - 예시 2: *"영상 보는 중이라 조용히 모아두고 있어요. 끝나면 뾱 알려드릴게요!"*
- **Wordmark & Logo**:
  - 딥 바이올렛(`#6E4FD0`) 배경 위에 따뜻한 노란 더듬이 방울을 단 말랑한 크림·라일락 뾱이 얼굴 심볼과 둥근 볼드 한글 워드마크 `뾱알림`.

---

## 2. System & Directory Architecture

Fixed Expo Router / React Native / TypeScript / NativeWind + Express / tRPC / Drizzle MySQL stack:

```text
/home/ubuntu/bbokalarm
├── app/
│   ├── _layout.tsx                 # Root providers (tRPC, QueryClient, Theme, BbokProvider, Global Overlay)
│   └── (tabs)/
│       ├── _layout.tsx             # 5-tab navigation (홈, 인박스, 체험, 캐릭터, 설정)
│       ├── index.tsx               # 홈: 캐릭터 히어로, 오늘 통계, 다가오는 리마인더, 최근 놓친 알림
│       ├── inbox.tsx               # 인박스: 놓친 알림·리마인더 목록, 필터/검색, 추가/스누즈/완료 모달
│       ├── overlay.tsx             # 체험 모드: 상황별 스마트폰 시뮬레이터 + 드래그 가능 캐릭터 오버레이
│       ├── character.tsx           # 캐릭터 스튜디오: 프리셋 12종 + 6개 파츠 탭 + 색상/스티커/성격 편집
│       └── settings.tsx            # 설정: 틈새 타이밍, 방해금지, 민감 보호, 차단/보안 앱, 데이터 관리
├── components/
│   ├── bbok/
│   │   ├── PpyokCharacter.tsx      # react-native-svg 모듈형 캐릭터 렌더러 (PartsData + GEO + 상태 표정)
│   │   ├── PartTile.tsx            # 부위별 크롭 썸네일 타일 (눈·입·귀·모자·스티커 확대 미리보기)
│   │   ├── ReminderCard.tsx        # 375px 안전 3버튼 액션 카드 (민감 마스킹·미리보기 숨김 반영)
│   │   ├── CreateReminderModal.tsx # 리마인더/알림 생성 & 편집 모달
│   │   ├── SnoozeModal.tsx         # 나중에/스누즈 선택 모달 (10분/30분/1시간/다음 틈새)
│   │   ├── ConfirmModal.tsx        # 웹/네이티브 공용 확인 모달 (Alert.alert 대체)
│   │   └── FloatingOverlayWidget.tsx # 실제 드래그 가능한 캐릭터 + 접이식 알림 패널
│   └── ui/icon-symbol.tsx          # SF Symbols <-> MaterialIcons 매핑 확장
├── shared/
│   ├── bbok-parts.ts               # 기존 PartsData.kt 기반 12개 카테고리 파츠 데이터, 프리셋 12종, 색상 스와치
│   ├── bbok-engine.ts              # 핵심 도메인 엔진: 등급 분류, OTP/민감 감지, DND/틈새/방해상황 전달 판단, 백오프, 성격별 반응 대사
│   └── types.ts                    # 공용 타입 내보내기
├── lib/
│   ├── bbok-context.tsx            # 디바이스 키 관리, tRPC 동기화, 로컬 스케줄러 & expo-notifications 브릿지
│   └── notifications.ts            # 네이티브 expo-notifications 스케줄링 + 웹 안전 폴백
├── drizzle/
│   └── schema.ts                   # users + bbokProfiles + bbokReminders + bbokSettings + bbokActivityLogs
├── server/
│   ├── db.ts                       # MySQL2 커넥션 풀(idleTimeout 240s) + Bbok CRUD/시드 쿼리
│   └── routers.ts                  # tRPC 라우터 (bbok.bootstrap, profile, reminders, settings, simulate, logs)
├── tests/
│   ├── bbok-engine.test.ts         # 전달 판단 엔진·DND·OTP 마스킹·백오프·대사·통계 정확성 단위 테스트
│   └── bbok-router.test.ts         # tRPC 백엔드 라우터 + 격리 DB CRUD/영속성 통합 테스트
└── assets/images/                  # 커스텀 앱 아이콘 6종 + 브랜드 일러스트 2종
```

## 3. Data & Persistence Design

- **Zero-Friction Owner Scoping**: 로그인 없이 즉시 앱을 사용할 수 있도록 클라이언트별 `deviceKey`를 생성·저장하고, 로그인 세션이 있으면 `user:<id>`, 비로그인 시 `device:<deviceKey>`를 `ownerKey`로 사용해 모든 캐릭터 설정, 리마인더, 인박스 상태, 방해금지 규칙, 오버레이 좌표가 MySQL DB에 영구 저장됩니다.
- **One-Time Seed Guarantee**: 최초 접속 시 `bbokProfiles` 레코드 생성과 함께 현실적인 한국어 예시 알림 6건(민수 회의 메시지, 김팀장 견적서 메일, 치과 예약 일정, 택배 도착, 은행 인증번호, 쇼핑 프로모션)을 1회만 시드하며, 이후 사용자의 수정·완료·삭제 상태를 재시작/새로고침 시 절대 덮어쓰지 않습니다.
- **Privacy & Sensitive Masking**: `shared/bbok-engine.ts`의 `hasSensitiveCode()`가 인증번호·보안코드·OTP 패턴을 감지하고, `maskSensitive` 또는 `hidePreview` 설정과 금융 앱 여부를 반영해 카드·오버레이·로그에서 본문 노출을 제어합니다.

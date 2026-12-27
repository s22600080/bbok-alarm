# 뾱알림 (Bbok Alarm)

뾱알림은 놓친 알림을 방해되지 않는 순간에 다시 알려 주는 보조 레이어입니다. 알림을 받을 때마다 캐릭터가 화면 위에 나타나 알려 주는 인터페이스를 설계하고, 그 기술 검증 자료와 시안을 이 저장소에 담습니다.

> **상태**: 출시 준비 중입니다. 제품 앱(`android/`)은 안드로이드 14·16 가상 폰에서 자동으로 시험하지만, 실제 휴대폰에서는 아직 확인하지 않았습니다. 웹 시안은 모의 실행입니다.

## 이 저장소가 담고 있는 것

뾱알림은 웹 시안에서 시작해 Android 실험 앱, 제품 앱 첫 구현까지 이어졌고, 흩어져 있던 저장소를 이곳으로 모았습니다. 어디까지 확인했고 무엇이 막혔는지는 [`history/HISTORY.md`](history/HISTORY.md)에 있습니다.

| 단계 | 위치 | 상태 |
|---|---|---|
| 웹 시안 | `web/` | 배포됨. 참고 평가 39점(저장 없음, 모바일 버튼 숨김 등 기록 참고) |
| Android 스파이크 | `spike-android/`와 더 새로운 `spike-ppyok/` | 실기기 검증 전 |
| 제품 앱 1차 구현 | `android/` | GitHub에서 빌드 통과, 실기기 확인 전 |
| 설계서 | `docs/` | v0.5 ~ v0.7 PDF |

## 구성

| 경로 | 내용 | 배포 |
|---|---|---|
| `android/` | 뾱알림 Android 앱 프로젝트 (Android Studio) | GitHub 소스만 |
| `spike-android/` | 실기기 검증용 스파이크 앱 (S1·S4·S2·S5 시험) | GitHub 소스만 |
| `web/` | 시안 메인 페이지, 개인정보처리방침, 캐릭터 꾸미기(`web/character/`) | Vercel |
| `web/mockups/` | 시안 모음 `index.html`과 시안 HTML (실험·모바일·프로토타입 4종, 한글 이름 사본 2종 포함) | Vercel (`/mockups/`) |
| `docs/` | 설계서 PDF 4종 (보완서 v0.5, 통합 설계서 v0.6.1, v0.7 통합본·정리본) | GitHub 소스만 |

`*.zip`은 `.gitignore`로 추적에서 제외합니다. 예전 스파이크 압축 파일 3개는 저장소에 올리지 않으며, 과거 커밋 이력에는 남아 있습니다(이력은 재작성하지 않습니다).

## 설계 기준

- 기준 문서는 `docs/뾱알림 통합 설계서 v0.6.1.pdf`입니다. `뾱알림_통합설계서_v0.7_통합본.pdf`는 v0.6.1과 Android 기술 검증 계획을 합친 전달용 문서이며, 충돌하면 v0.6.1 본문이 우선합니다.
- 설계서 기준 플랫폼은 Android입니다. iOS는 같은 방식의 오버레이를 전제하지 않고 운영체제 기능을 활용하는 대체 UX를 검토하는 단계입니다.
- 첫 통합 실험은 S1·S4·S2·S5 시험을 함께 수행합니다. S5는 v0.6.1에 따라 우선순위 1에 포함됩니다.
- 단계 판정은 개발 게이트, 기능 게이트, 출시 게이트 순서로 진행합니다.

## Android 스파이크 실행

1. 제품 앱: Android Studio(Ladybug 2024.2 이상)에서 `android/` 폴더를 엽니다. 자세한 내용은 [android/README.md](android/README.md)를 봅니다.
2. 실기기 검증: `spike-android/`를 엽니다. 시험 순서는 [spike-android/README.md](spike-android/README.md)를 봅니다.

## 웹 시안 로컬 보기

`web/index.html`은 외부 CDN 없이 열립니다. 다만 `/privacy.html`, `/mockups/` 링크는 절대 경로라 로컬에서는 깨집니다. 전체 링크는 https://bbok-alarm.vercel.app 에서 확인합니다. `web/mockups/`의 시안 HTML은 CDN의 React, Tailwind, Lucide를 불러오므로 인터넷 연결이 필요합니다.

소개·개인정보·캐릭터 꾸미기·화면 갤러리·시안 모음은 외부 폰트나 스크립트를 추가하지 않고 로컬 에셋만 사용합니다. 링크까지 함께 확인하려면 저장소 루트에서 `python3 -m http.server 8000 --directory web`을 실행한 뒤 `http://localhost:8000`을 엽니다. 옛 상호작용 시안 HTML과 Android 코드는 디자인 개편 대상에서 제외했습니다.

웹 회귀 검증은 `python3 -m unittest discover -s tests -v`로 실행합니다. 개인정보 원문과 표, 기존 DOM 계약, 로컬 링크와 출시 전 안내를 검사합니다. 실제 Chromium 검증도 하려면 `python3 -m pip install playwright==1.58.0`, `python3 -m playwright install chromium`을 실행한 뒤 `BBOK_BROWSER_TESTS=1 python3 -m unittest discover -s tests -v`를 사용합니다. 기존 Chromium을 쓰려면 `BBOK_CHROMIUM=/실행파일/경로`를 함께 지정합니다. 브라우저 검증은 320~1440px의 6개 폭, 키보드 조작, 알림 분류·중복 제거, 캐릭터 저장·되돌리기와 외부 요청 없이 동작하는지 확인합니다.

## 주의

- 웹 시안은 모의 실행입니다. 실제 권한 요청, 알림 수집, 다른 앱 위 표시, 금융·보안 앱 충돌은 Android 실기기에서만 검증할 수 있습니다.
- 시안의 알림 내용과 인물 이름은 모두 가상의 데이터입니다.
- 이 저장소에는 개인 알림 데이터, 계정 정보, 비밀 키를 넣지 않습니다.
- AI를 쓰지 않고 인터넷 권한도 없습니다. AI 캐릭터 만들기 서버(`server/`)는 필요 없어서 2026-12-26에 지웠습니다(git 이력에 있음).
- 앱과 웹은 캐릭터만 주고받습니다(`web/character/`, `Share.kt`). 받은 알림은 웹으로 보내지 않습니다.
- 예전 스파이크 압축 파일(zip 3개)은 `spike-android/`·`android/`의 구버전 사본이라 제거했습니다. 필요하면 git 이력에서 복원할 수 있습니다.

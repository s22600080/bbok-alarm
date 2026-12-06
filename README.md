# 뾱알림 (Bbok Alarm) — 스파이크와 시안

뾱알림은 놓친 알림을 방해되지 않는 순간에 다시 알려 주는 보조 레이어입니다. 이 저장소는 설계서 10.7 기준의 기술 검증 자료와 상호작용 시안을 담습니다.

> 상태: 개념 설계 단계입니다. Android 스파이크는 아직 실기기에서 검증하지 않았고, PASS를 주장하지 않습니다.

## 구성

| 경로 | 내용 | 배포 |
|---|---|---|
| `android/` | 뾱알림 제품 앱(Play 공개 목표). Android Studio 프로젝트 | GitHub 소스만 |
| `spike-android/` | 설계서 10.7 실기기 검증용 스파이크 앱(S1·S4·S2·S5) | GitHub 소스만 |
| `web/` | 시안, 개인정보처리방침, 캐릭터 생성 API(`web/api`) | Vercel 정적 사이트 + 서버 함수 |

## Android 스파이크 실행

1. Android Studio(Ladybug 2024.2 이상)에서 `android/` 폴더를 연다. 제품 앱의 설명은 [android/README.md](android/README.md)를 본다.
2. 실기기 검증 시험은 `spike-android/`를 연다. 시험 순서는 [spike-android/README.md](spike-android/README.md)를 본다.

## 웹 시안 로컬 보기

`web/index.html`을 브라우저로 열면 됩니다. 시안은 CDN의 React, Tailwind, Lucide를 불러오므로 인터넷 연결이 필요합니다.

## 주의

- 웹 시안은 모의 실행입니다. 실제 권한 요청, 알림 수집, 다른 앱 위 표시, 금융·보안 앱 충돌은 Android 실기기에서만 검증할 수 있습니다.
- 시안의 알림 내용과 인물 이름은 모두 가상의 데이터입니다.
- 이 저장소에는 개인 알림 데이터, 계정 정보, 비밀 키를 넣지 않습니다.

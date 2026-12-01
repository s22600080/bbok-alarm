# 뾰알림 Spike 테스트 앱 (ppyok-spike)

설계서 v0.7 10.7절의 Android 스파이크 앱입니다. 오버레이 캐릭터와 알림 리스너로
설계된 동작이 기기에 실제로 그렇게 동작하는지 실기에서 확인하는 테스트 전용 앱입니다.

- 소스: `app/src/main/java/kr/ppyok/spike/`
  - `Overlay.kt` — 화면 오버레이 캐릭터 표시/터치
  - `SpikeListener.kt` — 알림 리스너(SENT / NOTI_POSTED / NOTI_REMOVED)
  - `MainActivity.kt` — 권한 요청과 시나리오 실행 버튼
  - `BootReceiver.kt` — BOOT_COMPLETED → LISTENER_CONNECTED 간격 측정
  - `SpikeLog.kt` — 로그 수집(패키지명·ID 해시·사유 코드만 저장)
- 설계서: [`docs/`](docs/) — 뾰알림 통합설계서 v0.7 (PDF)

## 빌드

Android Studio(Ladybug 이상)에서 이 폴더를 열고 Sync → 기기에 설치합니다.
gradle wrapper가 없으면 Studio가 번들 Gradle로 동기화합니다.

## 시험 순서

1. 버튼 1~4로 권한 허용 (Android 13+ 사이드로드는 앱 정보 > ⋮ > 제한된 설정 허용 먼저)
2. S1: 테스트 알림을 보내 수신 확인 → 24~72h 방치, 간간이 SENT↔NOTI_POSTED(self=true) 개수 대조,
   재부팅 시 BOOT_COMPLETED→LISTENER_CONNECTED 간격 확인
3. S2: 테스트 알림을 탭 / 밀기 / 전체 지우기 / 그룹 일부 밀기 → NOTI_REMOVED의 reason 확인
   (앱 취소·타임아웃은 별도 앱 필요)
4. S4: 캐릭터 표시 → 탭 → 알림창 → 항목/닫기/바깥 터치. 바깥 터치가 아래 앱에 실제로
   전달되는지는 눈으로 확인. 회전·설정 앱·권한 해제 후 재시험
5. S5: 3번 권한 허용 후 "10초 뒤 표시" 누르고 금융·보안 앱 진입 → 경고 여부를 S5 메모 버튼으로 기록
6. 로그 전체 복사해서 전달

로그에는 패키지명·ID(해시)·사유 코드만 저장하며 알림 제목/본문은 저장하지 않습니다.

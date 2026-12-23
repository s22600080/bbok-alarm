# 출시 체크리스트

자동으로 못 하는 것들을 순서대로 적었습니다. 위에서부터 하면 됩니다.

## 1. 서버
- [ ] Fly.io에 올린다(루트의 `fly.toml`에 하루 상한 100장이 이미 들어 있음). 저장소 루트에서:
```bash
fly auth signup            # 처음이면. 카드 등록이 필요할 수 있음
fly launch --no-deploy --copy-config   # 앱 이름이 겹치면 fly.toml의 app을 바꾸기
fly volumes create ppyok_data --size 1 --region nrt
fly secrets set IMAGE_API_KEY=<OpenAI 키>   # 키는 채팅이나 저장소에 붙여 넣지 말 것
fly deploy
fly scale count 1          # SQLite 볼륨은 머신 1대에만 붙음
```
- [ ] 서버 환경 변수: `IMAGE_PROVIDER=openai`, `IMAGE_API_KEY`, `GLOBAL_DAILY_CAP`(하루 최대 비용 = 그림 한 장 값 × 이 숫자, 꼭 정하기), 필요하면 `IMAGE_QUALITY=low`. 키 없이도 서버는 뜨지만 AI 생성은 503.
- [ ] 배포한 주소로 확인: `curl https://<도메인>/healthz`, `https://<도메인>/privacy.html`
- [ ] `POST /v1/devices`를 같은 IP에서 `REGISTER_PER_IP_HOUR`+1번 불러 429가 나는지 확인 (프록시 뒤에서 `TRUST_PROXY` 설정이 맞는지 검증)

## 2. 개인정보처리방침
- [ ] 문의 이메일을 서버 설정으로 넣는다: `fly secrets set CONTACT_EMAIL=<내 이메일>`. 방침 문서에 저절로 표시된다.
- [ ] 법률 검토를 받는다. (이 문서는 코드 동작에 맞춰 쓴 것이고 법률 검토를 거치지 않았습니다.)
- [ ] 방침 주소가 서버 주소 아래 `/privacy.html`이 아니면 빌드에 `PPYOK_PRIVACY_URL`을 준다.

## 3. 서명 키 (한 번만)
```bash
keytool -genkeypair -v -keystore ppyok-upload.jks -alias ppyok -keyalg RSA -keysize 4096 -validity 10000
```
- [ ] `.jks` 파일과 비밀번호를 저장소 밖 안전한 곳에 백업한다. 잃어버리면 업데이트를 못 올릴 수 있습니다. (`.gitignore`가 `*.jks`를 막고 있습니다.)
- [ ] `~/.gradle/gradle.properties`에 다음을 넣는다(저장소에 넣지 않는다).
```
PPYOK_STORE_FILE=C:/경로/ppyok-upload.jks
PPYOK_STORE_PASSWORD=...
PPYOK_KEY_ALIAS=ppyok
PPYOK_KEY_PASSWORD=...
PPYOK_API_BASE=https://<서버 도메인>
```

### 컴퓨터에 개발 도구가 없을 때 (GitHub가 대신 빌드)
- [ ] 저장소 Settings → Secrets and variables → Actions에 넣는다.
  - Secrets: `PPYOK_KEYSTORE_BASE64`(.jks를 base64로 바꾼 글자), `PPYOK_STORE_PASSWORD`, `PPYOK_KEY_ALIAS`, `PPYOK_KEY_PASSWORD`
  - Variables: `PPYOK_API_BASE`(예: `https://bbok-alarm.fly.dev`)
  - Windows PowerShell에서 base64 만들기: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("ppyok-upload.jks")) | Set-Clipboard`
- [ ] Actions → `release` → Run workflow. 끝나면 `ppyok-release`에서 스토어용 `.aab`와 시험용 `.apk`를 받는다.

시험용 디버그 APK는 `ci` 작업이 끝날 때마다 저절로 만들어진다.

## 4. 빌드와 기기 시험
- [ ] `cd android && ./gradlew bundleRelease` (결과: `app/build/outputs/bundle/release/app-release.aab`)
- [ ] 실기기에서 확인: 알림 수신, 캐릭터 표시, 누르면 알림 목록, 금융·보안 앱에서 숨김, 7일 삭제, 서버 데이터 삭제, AI 캐릭터 생성
- [ ] 카카오톡 등 주로 쓰는 앱의 알림이 캐릭터를 띄우는 등급으로 분류되는지 확인 (카테고리를 안 주는 앱은 일반 등급이 됨)
- [ ] 직접 설치한 APK에서는 Android 13 이상에서 알림 접근이 회색이면 앱 정보의 "제한된 설정 허용"을 누른다.

## 5. Play Console
- [ ] 개발자 계정, 앱 만들기 (패키지명 `kr.bbok.ppyok`은 올린 뒤 못 바꿈 — 이대로 갈지 먼저 확정)
- [ ] 개인정보처리방침 URL 등록
- [ ] 데이터 보안 양식: 서버로 가는 것은 사용자가 적은 캐릭터 설명(AI 생성용)과 익명 기기 토큰뿐, 알림 내용은 기기 안에서만 처리
- [ ] 민감 권한 선언: 알림 접근, 다른 앱 위에 표시(`SYSTEM_ALERT_WINDOW`), 사용 기록 접근(`PACKAGE_USAGE_STATS`)의 사용 목적과 시연 영상
- [ ] 스토어 등록정보: 문구와 양식 답안은 `docs/STORE_LISTING.md`에 준비돼 있다. 실기기 스크린샷은 직접 찍는다.
- [ ] 내부 테스트 트랙에 먼저 올려 본다 → 비공개 테스트 → 프로덕션

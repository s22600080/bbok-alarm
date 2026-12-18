# 뾱알림 서버

AI 캐릭터 생성과 사용량 관리, 서버 데이터 삭제를 맡는 작은 API입니다. **알림 내용(제목·본문·앱 이름)은 받지도 저장하지도 않습니다.** 알림은 계속 기기 안에서만 처리됩니다.

TypeScript + [Hono](https://hono.dev) + 내장 SQLite(`node:sqlite`). Node 22.13 이상이 필요합니다. 같은 프로세스가 `web/`(개인정보처리방침, 시안)도 서빙합니다.

## 실행

```bash
cd server
npm install
cp .env.example .env        # 필요하면 수정
IMAGE_PROVIDER=fake npm run dev   # 가짜 이미지로 로컬 시험. 실제 생성은 openai + IMAGE_API_KEY
npm test                    # 테스트 16개
```

환경 변수는 `.env.example`에 설명이 있습니다. `IMAGE_PROVIDER`를 정하지 않으면 AI 생성만 503이고 나머지는 동작합니다. (`.env` 파일을 자동으로 읽지는 않습니다. 쉘이나 호스팅 서비스의 환경 변수로 넣으세요.)

## API

모든 요청과 응답은 JSON입니다. `/v1/devices`를 뺀 `/v1/*`는 `Authorization: Bearer <token>`이 필요합니다.

| 메서드와 경로 | 설명 |
|---|---|
| `GET /healthz` | 상태 확인 |
| `POST /v1/devices` | 익명 기기 등록. `201 {deviceId, token}`. IP당 시간당 `REGISTER_PER_IP_HOUR`회 |
| `GET /v1/me` | `{deviceId, aiLimit, aiRemaining, resetsAt}` |
| `POST /v1/characters` | `{description(2~100자), style?: soft3d\|line\|watercolor\|pixel}` → `{imageBase64, aiRemaining}`. 설명·그림은 서버에 저장하지 않음. 투명 배경 PNG |
| `DELETE /v1/me` | 이 기기 등록과 사용 기록 삭제. `204` |

오류: `400 invalid_request`, `401 unauthorized`, `413 too_large`, `422 rejected`, `429 quota_exceeded`(`Retry-After`)·`busy`·`rate_limited`, `502 upstream_failed`, `503 not_configured`·`capacity`.

## 비용과 남용 방지
- 설명은 사용자가 자유롭게 적기 때문에 같은 그림을 다시 쓸 수 없어, 그림 한 장마다 이미지 서비스 비용이 듭니다. 상한은 두 겹입니다.
  - 기기마다 24시간에 `AI_DAILY_QUOTA`번(기본 3)까지, 동시에 하나씩만 만들 수 있습니다.
  - 전체로 24시간에 `GLOBAL_DAILY_CAP`장(기본 300)까지. 넘으면 `503 capacity`로 막고 다음 날 풀립니다. **하루 최대 비용 = 그림 한 장 값 × 이 숫자**이니 배포할 때 꼭 정해 주세요. `IMAGE_QUALITY=low`로 장당 비용을 낮출 수 있습니다.
- 그림을 받은 경우만 횟수에 셉니다. 실패하거나 설명이 거절된 경우는 세지 않습니다.
- 적은 설명은 그림을 요청하기 전에 OpenAI 검사 API(무료)로 확인하고, 걸리면 `422 rejected`입니다. 검사가 안 되면 안전하게 막습니다(`502`). `MODERATION=off`로 끌 수 있습니다.
- 설명은 따옴표 안의 "그림 설명"으로만 프롬프트에 들어가고, 안의 지시는 따르지 않게 합니다. 2~100자, 제어·보이지 않는 문자는 거부합니다.
- 설명과 그림은 서버에 저장하지 않습니다. 기기 등록과 생성 시각(횟수 계산용)만 남습니다.
- 이미지 서비스가 돌려준 데이터가 PNG가 아니면 저장하지 않습니다.
- `DEVICE_RETENTION_DAYS`(기본 180일) 동안 쓰지 않은 기기 등록은 자동 삭제합니다.

## 배포
SQLite 파일(`DB_PATH`)이 남아 있어야 하므로 디스크가 유지되는 곳(Fly.io 볼륨, Render 디스크, 직접 운영하는 VM 등)에 두세요. Vercel 같은 서버리스에는 맞지 않습니다.

```bash
docker build -f server/Dockerfile -t ppyok-server .   # 저장소 루트에서
docker run -p 8080:8080 -v ppyok-data:/data -e IMAGE_PROVIDER=fake ppyok-server
```

앞단에 프록시(로드 밸런서)가 있을 때만 `TRUST_PROXY=1`로 두세요. 이때는 `X-Forwarded-For`의 가장 오른쪽 값을 클라이언트 IP로 씁니다. 프록시 없이 켜면 IP 제한을 우회당할 수 있습니다. Dockerfile은 이 환경에서 빌드해 보지 못했습니다.

Android 앱은 `PPYOK_API_BASE`(예: `https://api.example.com`)를 `~/.gradle/gradle.properties`나 환경 변수로 줘서 서버 주소를 정합니다. 릴리스 빌드에서 주지 않으면 연결되지 않고 기본 캐릭터만 씁니다. 디버그 빌드의 기본값은 에뮬레이터의 `http://10.0.2.2:8787`입니다.

## 알려진 한계
- 계정이 없는 익명 구조라서 앱을 지웠다 다시 깔면 새 기기로 등록됩니다. 기기 간 동기화가 필요하면 로그인 도입이 먼저입니다(Play의 계정 삭제 요건도 따라옵니다).
- 속도 제한은 단일 인스턴스 기준입니다. 여러 대로 늘리면 SQLite 대신 공유 DB가 필요합니다.

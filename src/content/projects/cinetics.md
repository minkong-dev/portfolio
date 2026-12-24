---
title: Studio Cinetics
summary: "시나리오를 입력받아 드라마 및 숏폼 등을 제작하는 웹 SaaS 입니다. \n 프론트엔드 및 백엔드와 인프라, PG 결제인 토스페이먼츠 연동, \n상용 모델 API를 통한 생성 파이프라인을 설계하였습니다."
category: web
period: 2026.12.07 ~ 2026.12.18
role: 회사 프로젝트. 아키텍처 설계, 구현(AI 에이전트 사용), 검증
status: 테스트 서버 배포
stack:
  서버: [FastAPI, PostgreSQL, NATS JetStream, Caddy]
  인프라: [Docker Compose]
  UI: [React]
links: {}
order: 2
featured: true
hero: { image: ./cinetics/ledger.png, alt: "크레딧 사용 내역 UI. 지급, 보류, 사용, 구독 행이 시간순으로 쌓여 있습니다", caption: "크레딧 사용 내역입니다. AI 생성 공급사 자리에는 개발용 가짜 공급사를 연결했습니다." }
shots:
  - { src: ./cinetics/generate.png, alt: "영상 생성 결과 UI" }
  - { src: ./cinetics/editor.png, alt: "타임라인 편집 UI" }
scope:
  - Java, Python 혼재로 인한 서버 불안정성을 FastAPI를 통한 MSA로 재설계
  - NATS 메시지 브로커 Pub/Sub 구조 및 생성 대기열 큐 구현
  - 크레딧, 원화 입출금 등 결제 DB 세분화 및 보안
  - PG결제(토스페이먼츠) 연동
  - Oracle Cloud 배포 및 CI 구성
  - 오픈소스 영상편집 Tool (FilmCraft) 이식
results:
  - {"label": "메일 발송 명령 12개를 발행한 직후 컨테이너 재시작", "afterText": "메일 12통, 이벤트 12개. 유실 0건, 중복 0건", "cond": "실제 NATS, Postgres, 메일 서버 컨테이너로 테스트", "home": true}
  - {"label": "생성 작업의 단계 5개에서 컨테이너 6종을 1개씩 중단", "afterText": "모든 경우 크레딧 1번 차감 또는 차감 없이 해제"}
  - {"label": "postgres 를 일시 중지한 동안 명령이 6회 넘게 재전달", "afterText": "메일 1통, 이벤트 1개, 실패 횟수 0"}
  - {"label": "메일 발송 중 account 컨테이너를 강제 종료", "afterText": "재시작 후 메일 1통"}
  - {"label": "발행하지 않은 outbox 5행이 있는 상태로 강제 종료", "afterText": "재시작 후 순서대로 1번씩 발행"}
  - {"label": "메일 서버 중지, 재전달 간격 1초", "afterText": "5회 실패 뒤 dead 기록과 delivery_failed 이벤트 1개"}
  - {"label": "이전한 연출 엔진과 원본의 판정 비교", "afterText": "사례 47개 모두 일치"}
---
**대본과 인물 자료로 AI 영상을 생성하고 크레딧으로 결제하는 서비스의 서버**를 개발했습니다.

사용자가 대본과 인물, 장소 자료를 등록하면 외부 AI 생성 공급사에 이미지, 영상, 음성 생성을 요청하고, 결과를 저장한 뒤 사용한 만큼 크레딧을 차감하는 서버입니다. 기존 서버는 기능이 없는 데모 단계였고 Java 서버와 Python 코드가 함께 있었으나, Java 코드는 Python 코드의 동작을 따라 작성한 코드여서 언어 2개를 유지할 이유가 없었습니다. 그래서 필요 없는 Java 코드를 Python 으로 통합해 FastAPI 로 스택을 단순화하고, 새 저장소에서 도메인 11개의 MSA 로 다시 설계했습니다.

생성 1건이 몇 분에서 몇 시간 걸리므로, 서버가 중간에 재시작되어도 작업이 유실되거나 크레딧이 이중 차감되지 않는 것을 우선으로 설계했습니다. 실제 NATS, Postgres 컨테이너에 장애를 발생시킨 테스트에서 유실과 중복은 0건이었고, 운영 서버 배포는 아직 진행하지 못했습니다.

---

## 프로젝트 개요

### 목표
- **작업 유실 방지**: 서버가 중간에 재시작되어도 진행 중인 작업과 크레딧이 유실되지 않도록 했습니다.
- **이중 차감 방지**: 같은 메시지가 2번 전달되어도 크레딧은 1번만 차감되고, 잔액은 항상 원장 기록의 합과 같도록 했습니다.
- **웹훅 검증**: 공급사 웹훅이 중복되거나, 순서가 바뀌거나, 위조되어 도착해도 처리 결과가 달라지지 않도록 했습니다.
- **스택 단순화**: Java 와 Python 이 혼재하던 서버를 Python, FastAPI 로 통합했습니다.

### 결과
- 메일 발송 명령 12개를 발행한 직후 컨테이너를 재시작해도 메일 12통이 발송되고 이벤트 12개가 발행됐습니다 (유실 0건, 중복 0건).
- 생성 작업의 단계 5개에서 컨테이너 6종을 1개씩 중단해도, 크레딧은 1번만 차감되거나 차감 없이 해제됐습니다.
- postgres 를 일시 중지한 동안 같은 명령이 6회 넘게 재전달됐으나 메일은 1통만 발송됐습니다 (실패 횟수 0).
- 이전한 연출 엔진과 원본의 판정을 사례 47개로 비교해 모두 일치했습니다.
- AI 생성 공급사와 결제사는 가짜 서버로, 객체 저장소는 S3 규격 서버 컨테이너로 대체해 검증했고, 스테이징 서버와 운영 서버 배포는 진행하지 못했습니다.

### 구조적 특징
- **MSA + 메시지 버스**: 도메인 1개를 마이크로서비스 1개(폴더 1개, 컨테이너 1개)로 구성하고, 도메인간 통신은 NATS JetStream 을 통하도록 했습니다.
- **outbox / inbox**: DB 변경과 메시지 발행을 트랜잭션 1개에 묶어, 컨테이너가 어느 지점에서 종료되어도 처리 결과가 1번만 남도록 했습니다.
- **추가만 허용하는 원장**: 크레딧 원장은 행 추가만 허용하고, 잔액은 원장의 트리거만 수정하도록 했습니다.
- **웹훅은 알림으로만 사용**: 웹훅 본문을 그대로 반영하지 않고, 공급사 조회 API 의 현재 상태를 기준으로 처리하도록 했습니다.

---

## UI

![대본 작업 UI](./cinetics/scenario.png)
*대본 작업. 소재 찾기부터 검수까지 6단계는 단계마다 생성 결과를 확정한 뒤 다음 단계로 이동하고, 7번째 단계에서 최종 확정합니다.*

![영상 생성 UI](./cinetics/generate.png) ![타임라인 편집 UI](./cinetics/editor.png)
*왼쪽은 영상 생성, 오른쪽은 타임라인 편집. 개발 환경이며 AI 생성 공급사 자리에 가짜 공급사를 연결해 결과에 FAKE VIDEO, FAKE FRAME 이 표시됩니다.*

---

## 시스템 구성

```figure
src: cinetics/fig-system.svg
wide: true
alt: 브라우저와 외부 공급사, caddy, gateway, 도메인 컨테이너 9개, NATS JetStream, scheduler 의 연결
```

프로젝트는 MSA 로 이루어져 있어, 각 마이크로서비스(도메인)끼리는 NATS JetStream 을 통한 메시지 버스를 사용합니다. 다만 UI 의 요청은 응답을 기다려야 하므로, 마이크로서비스 중 gateway 만 다른 마이크로서비스를 직접 호출합니다 (요청 1개에 응답 1개).

도메인 11개 중 DB 를 사용하는 도메인은 9개이며, 모든 컨테이너는 서버 1대의 Docker Compose 로 실행합니다.

| 컨테이너 | 역할 |
|---|---|
| gateway | 외부 요청의 진입점. 로그인 확인, CSRF 검증, 요청 크기 제한, 웹훅 수신 |
| orchestrator | 여러 도메인을 거치는 작업의 순서 관리. 업무 데이터는 없음 |
| account | 가입, 로그인, 소셜 로그인, 세션, 이메일 발송 |
| billing | 크레딧 원장(보류, 확정, 해제), 결제, 구독, 대사(결제사 기록과 내부 기록 대조) |
| scenario, library, directing | 대본, 인물과 장소 자료(버전 포함), 컷 분할과 연출 판단 |
| generation | AI 생성 공급사 호출, 공급사 작업 번호 기록, 결과 수신 |
| assembly | FFmpeg 로 영상 합치기 |
| persistence | 파일 저장, 조회, 삭제, 사용 용량. 파일 접근 권한은 해당 도메인만 가짐 |
| scheduler | 정기 작업 시각마다 이벤트 발행 |
| postgres, nats, caddy, backup | DB, 메시지 브로커, HTTPS 와 프론트엔드 빌드 파일 제공, 백업 |

---

## 설계 결정

| 결정 | 이유 | 감수하는 것 |
|---|---|---|
| 도메인간 통신은 NATS JetStream | 생성 1건이 몇 분 이상 걸려, 요청을 전달하고 결과를 나중에 받는 흐름이 서비스의 대부분. 재전달과 중복 제거를 브로커가 제공 | outbox 구현 필요 |
| Postgres 1대, 도메인별 스키마와 전용 DB 계정 | 도메인간 데이터 경계를 DB 권한으로 검증. 다른 도메인의 테이블은 조회 권한이 없고 스키마간 FK 도 없음 | 도메인을 넘는 트랜잭션 불가. 보류, 확정, 해제를 이벤트로 처리 |
| owner_id 컬럼이 있는 모든 테이블에 RLS 적용 (`FORCE` 로 테이블 소유 계정에도 적용) | 사용자간 데이터 격리를 DB 가 검증. 요청자(`app.user_id`)를 설정하지 않은 트랜잭션은 조회되는 행이 0개 | 만료, 대사, 탈퇴처럼 여러 사용자의 행을 다루는 작업은 RLS 를 우회하는 별도 DB 계정(`<도메인>_system`)으로만 실행 |
| orchestrator 직접 구현 | 별도 엔진 서버 없이 NATS 와 DB 로 충분 | 진행 기록, 재시도, 타임아웃, 되돌리기를 직접 구현하고 테스트 |
| 공통 기반 코드는 패키지 1개(kit) | outbox, inbox, DB 연결과 RLS 설정, NATS 연결, health 를 도메인 11곳에 복사하면 한 곳의 수정이 나머지에 반영되지 않음 | kit 변경은 모든 도메인에 영향 |
| 외부 웹훅은 gateway 가 받는 즉시 NATS 에 원문 그대로 저장하고 200 응답 | 공급사의 응답 제한 시간이 짧고 재전송 횟수가 적음. 담당 도메인이 중단되어도 웹훅이 유실되지 않음 | 서명이 없는 공급사의 위조 웹훅도 저장됨. gateway 에서 본문 크기와 IP 별 횟수 제한 |
| 웹훅은 알림으로만 사용하고, 처리 전에 공급사 조회 API 로 현재 상태를 다시 조회 | 토스페이먼츠의 `PAYMENT_STATUS_CHANGED` 웹훅에는 중복 판별용 `eventId` 가 없음. 서명이 없는 공급사도 있음. 조회 결과를 기준으로 하면 중복, 순서 변경, 위조 웹훅이 결과에 영향을 주지 않음 | 웹훅 수신시마다 조회 API 호출 발생 |
| 공급사가 제한 시간 안에 결과를 주지 않으면 재요청하지 않고 작업 번호로 계속 조회 | 늦게라도 완성되면 정상 처리되어 이중 비용이 발생하지 않음 | 생성 1건의 크레딧이 최대 24시간(설정값) 보류됨 |
| 파일은 브라우저와 객체 저장소가 presigned URL 로 직접 전송 | 큰 영상 파일이 서버를 거치지 않음 | persistence 가 주소 발급 권한을 전담 |
| UI 알림은 SSE | 알림은 서버에서 브라우저로 한 방향뿐. 쿠키, CORS, 자동 재연결을 브라우저가 기본 제공 | 양방향 실시간 기능이 필요하면 WebSocket 추가 |
| Redis 미사용 | 캐시가 필요한 반복 조회가 아직 없음 | DB 조회가 병목이 되면 재검토 |

---

## API

### 공통 규칙
| 항목 | 규칙 |
|---|---|
| 주소 | `/api/<자원 복수형>/<id>/<하위 자원>`. 동작이 자원으로 표현되지 않을 때만 `POST .../<동사>` (예: `/confirm`) |
| 본문 | JSON, snake_case. 시각은 RFC 3339 UTC, 크레딧은 문자열(`"32.50"`), 원화는 정수 |
| 로그인 | 세션 쿠키(HttpOnly, Secure, SameSite=Lax). GET, HEAD, OPTIONS 외의 요청은 `X-CSRF-Token` 헤더 필수, 세션이 없는 요청은 `Origin` 이 서비스 주소와 같아야 함 |
| 오래 걸리는 작업 | `202 Accepted` 와 `job_id` 를 바로 반환. 진행은 SSE 알림, 결과는 `GET /api/jobs/<id>` 로 조회 |
| 중복 요청 | 크레딧이 차감되거나 결제가 발생하는 POST(생성 요청, 주문 생성)는 `Idempotency-Key` 헤더 필수. 같은 사용자의 같은 키는 첫 응답을 반환 (키 보관 24시간) |
| 목록 | `?cursor=<마지막 id>&limit=<개수>`. id 가 uuidv7 이므로 id 순서가 생성 순서 |
| 오류 | `application/problem+json` (RFC 9457). 내부 정보(SQL, 경로, 공급사 원문)는 응답에 넣지 않고 로그에만 기록 |
| 다른 사용자의 자원 | 없는 자원과 같은 404 반환 |
| 파일 | 요청 본문 상한 1MB. 파일은 본문으로 받지 않고 presigned URL 로만 전송 |

- **잔액 부족**: 잔액이 부족한 생성 요청(`POST /api/jobs`)도 `202` 로 접수하고, 크레딧 보류 단계에서 작업이 `billing.insufficient_credits` 로 실패합니다. 409 를 바로 반환하려면 orchestrator 가 billing 의 잔액을 직접 조회해야 하는데, gateway 만 다른 도메인을 직접 호출한다는 규칙과 충돌해 사용하지 않았습니다. 그래서 클라이언트는 잔액 부족을 요청 직후에 알 수 없고 작업 실패로 확인합니다.
- **SSE 알림**: gateway 가 작업 상태 변경과 잔액 변경 이벤트 2개를 구독해 `GET /api/events` 연결로 전달합니다. 알림에는 작업 번호와 상태만 넣고, 내용은 클라이언트가 HTTP 로 다시 조회합니다 (사용자 1명당 연결 3개, 60초마다 세션 재검증).

### gateway 와 도메인의 경계
| 항목 | 규칙 |
|---|---|
| 직접 호출 대상 | 도메인 8개와 account 의 세션 확인 1개. 도메인끼리는 HTTP 로 호출하지 않음 |
| 타임아웃 | 5초 (세션 확인 2초, health 1.5초, 결제 승인과 구독 시작은 120초). 초과시 504, 연결 실패시 502 반환. gateway 는 재시도하지 않음 |
| 사용자 전달 | gateway 가 확인한 사용자를 `X-User-Id`, `X-User-Role` 헤더로 전달. 요청이 보낸 같은 이름의 헤더는 삭제. 세션 쿠키는 account 에만 전달 |
| 도메인의 요청 검증 | `/health`, `/health/serve` 외의 모든 경로에서 `X-Gateway-Secret` 헤더가 같은 요청만 처리하고, 없거나 다르면 403 |
| 요청 추적 | gateway 가 요청마다 `X-Request-Id` 를 생성해 대상에 전달하고 응답 헤더에 추가 |
| 횟수 제한 | 로그인은 IP 별 5분에 20회, 가입과 비밀번호 재설정은 1시간에 10회. 일반 요청은 사용자별 분당 120회, 세션이 없는 요청은 IP 별 분당 60회. 초과시 429 와 `Retry-After` |
| 웹훅 수신 | `/webhooks/{provider}` 는 `/api` 밖에 두어 쿠키, CSRF 검증을 받지 않음. 본문 256KiB 초과 413, IP 별 분당 600회 초과 429. 서명을 검증하지 않는 공급사는 모든 IP 를 합산해 분당 300회. stream 이 저장을 확인한 뒤 200, 확인하지 못하면 503 |

---

## 생성 1건의 흐름

브라우저 요청은 gateway, orchestrator 순서로 전달됩니다. orchestrator 는 billing 에 크레딧 보류, generation 에 생성, persistence 에 저장을 순서대로 명령하고, 마지막에 billing 에 확정 또는 해제를 명령합니다. 각 단계는 명령 메시지(`command.<도메인>.<동작>`)와 결과 이벤트(`event.<도메인>.<사실>`) 1쌍입니다.

| 순서 | 명령 | 실패시 처리 |
|---|---|---|
| 1 | `command.billing.reserve` (보류) | 크레딧 부족이면 작업 종료 |
| 2 | `command.generation.start` | 4b 로 이동 |
| 3 | `command.persistence.store` | 4b 로 이동 |
| 4a | `command.billing.capture` (확정) | 다시 보낼 수 있는 실패면 새 message_id 로 다시 발행 |
| 4b | `command.billing.release` (해제) | 4a 와 같음 |

```seq
caption: 정상 처리 1건의 메시지 순서. orchestrator 는 결과 이벤트를 받을 때마다 다음 명령 1개를 보냅니다.
lanes: [orchestrator, billing, generation, AI 생성 공급사, persistence]
laneWidth: 172
steps:
  - [orchestrator, billing, command.billing.reserve]
  - [billing, orchestrator, event.billing.reserved]
  - [orchestrator, generation, command.generation.start]
  - [generation, AI 생성 공급사, 생성 요청]
  - [generation, orchestrator, event.generation.submitted]
  - { note: "몇 분에서 몇 시간이 걸립니다\n웹훅은 조회 시점을 앞당기는 알림으로만 씁니다", at: generation, to: AI 생성 공급사 }
  - [AI 생성 공급사, generation, 웹훅]
  - [generation, AI 생성 공급사, 작업 번호로 상태 조회]
  - [generation, orchestrator, event.generation.completed]
  - [orchestrator, persistence, command.persistence.store]
  - [persistence, orchestrator, event.persistence.stored]
  - [orchestrator, billing, command.billing.capture]
  - [billing, orchestrator, event.billing.captured]
```

```figure
src: cinetics/fig-job-steps.svg
alt: 생성 작업의 단계. reserve, queued, generating, delayed, store, capture 순서로 이동하고 실패하면 release 로 이동합니다
caption: 상자 위는 해당 단계로 들어갈 때 보내는 명령, 화살표 위는 받은 결과 이벤트입니다. 결과 이벤트의 순서가 바뀌어 도착한 경우의 이동은 생략했습니다.
```

- **단계와 맞지 않는 이벤트**: orchestrator 는 작업의 현재 단계와 맞지 않는 이벤트(중복, 늦은 도착, 순서가 바뀐 도착)를 처리 없이 ack 합니다.
- **해제 뒤 도착한 결과**: 차감하지 않은 작업의 파일을 남기지 않기 위해, 해제 단계로 이동한 뒤 도착한 생성 완료 이벤트는 저장을 시작하지 않고, 해제 뒤 도착한 저장 완료 이벤트는 해당 파일을 삭제 대상으로 수정합니다.
- **종료 조건**: 보류한 작업은 확정 1번 또는 해제 1번으로 종료되고, 작업의 상태 변경은 DB 트리거가 허용한 방향으로만 저장됩니다.
- **취소와 기한 초과**: generation 에 취소 명령을 함께 보내고 보류를 해제합니다. 공급사에 이미 보낸 요청은 취소하지 않고 결과를 폐기합니다.

### 생성 요청 대기 큐
요청을 다수 등록한 사용자 1명이 다른 사용자의 대기 시간을 늘리지 않도록, 생성 요청은 DB 테이블의 대기 큐에 넣고 공급사별 동시 처리 한도만큼만 전송합니다. 한도에 여유가 생기면 해당 공급사에 보낸 적이 없는 사용자, 마지막으로 보낸 시간이 오래된 사용자 순서로 1개씩 전송하고, 같은 사용자 안에서는 접수 순서로 전송합니다.

```sql
with pick as (
  select r.id
  from generation.requests r join generation.models m on m.model_id = r.model_id
  where r.provider = %(provider)s and r.status = 'queued'
    and (r.next_attempt_at is null or r.next_attempt_at <= %(now)s)
    -- 공급사에 전송한 요청 수가 모델의 동시 처리 한도보다 작을 때만 선택합니다.
    and (select count(*) from generation.requests s
         where s.provider = r.provider and s.status = 'submitted') < m.concurrency_limit
  -- 보낸 적이 없는 사용자, 마지막으로 보낸 시간이 오래된 사용자 순서입니다. id 는 uuidv7 이므로 접수 순서입니다.
  order by (select max(s.submitted_at) from generation.requests s
            where s.provider = r.provider and s.owner_id = r.owner_id) asc nulls first, r.id
  limit 1 for update of r skip locked
)
update generation.requests r
set status = 'submitted', submit_started_at = %(now)s, submitted_at = %(now)s,
    submit_attempts = r.submit_attempts + 1, next_attempt_at = null, updated_at = %(now)s
from pick where r.id = pick.id
returning r.*
```

- **한도 초과 방지**: 공급사별 advisory lock 을 획득한 트랜잭션 1개에서만 실행하도록 했습니다.
- **커밋 후 전송**: 요청을 submitted 로 수정해 커밋한 뒤 공급사에 전송합니다. 전송한 뒤 커밋이 실패하면 같은 요청을 다시 전송하게 되기 때문입니다.
- **전송 실패**: 공급사가 처리하지 않은 요청(429, 연결 실패)은 30초, 60초 뒤 다시 전송합니다 (3회까지). 결과를 알 수 없는 요청은 공급사에 작업이 없는 것을 조회로 확인한 경우에만 다시 전송하고, 조회 API 가 없는 공급사의 요청은 결과 불명으로 실패 처리합니다.

### 재전송 간격이 받는 도메인의 재전달 시간보다 짧음
**문제점**:
- orchestrator 가 생성 결과를 대본에 저장하는 명령(apply)을 재전송하는 간격(120초)이 scenario 가 실패한 명령을 재전달받는 시간(최대 약 306초)보다 짧아, 같은 작업의 명령 2개가 동시에 처리될 수 있었습니다.
- 2번째 전달은 대본 행을 잠그기 전에 저장된 버전을 조회해 1번째가 저장한 버전을 확인하지 못하고 버전 충돌로 거절했고, orchestrator 는 결과가 저장된 작업의 크레딧을 차감하지 않고 해제할 수 있었습니다.
- 저장 단계의 기한(60초 × 4회)도 persistence 의 다운로드 허용 시간(2,400초)보다 짧아, 느리게 도착한 결과를 폐기할 수 있었습니다.

**개선 방안**:
- 저장된 버전의 조회를 잠금 뒤로 이동해, 잠금을 기다린 전달이 먼저 저장된 버전을 확인하도록 했습니다.
- 재전송 간격의 기본값을 360초(재전달 합계 156초 + 전달 5회의 ack 대기 150초 = 306초보다 김)로 수정하고, 재전송마다 2배씩 3,600초까지 늘어나도록 했습니다.
- 저장 단계의 기한은 600초 × 4회로 수정해 persistence 의 다운로드 허용 시간과 맞췄습니다.
- 다른 도메인의 작업 시간에 의존하는 기한은 설정의 주석에 상대 도메인의 값을 함께 작성하도록 했습니다.

---

## 메시지 전달 규칙

NATS JetStream 은 메시지를 최소 1회 전달하므로, 같은 메시지가 2번 전달되는 경우와 DB 에는 반영됐는데 메시지 발행 전에 컨테이너가 종료되는 경우를 모두 처리해야 했습니다.

```figure
src: cinetics/fig-outbox.svg
alt: 보내는 도메인의 트랜잭션과 발송 작업, NATS, 받는 도메인의 트랜잭션. 컨테이너가 종료될 수 있는 지점 3곳
```

| 항목 | 규칙 |
|---|---|
| 보내기(outbox) | 업무 데이터 변경과 같은 트랜잭션으로 `outbox` 테이블에 메시지를 저장. 발송 작업이 `seq` 순서로 발행하고 NATS 가 저장을 확인한 행에만 `sent_at` 기록. 확인하지 못하면 해당 행에서 중단하고 1초에서 30초까지 간격을 늘려 재시도 |
| 받기(inbox) | `inbox` 의 `message_id` 행을 잠그고, 처리와 완료 기록을 트랜잭션 1개로 커밋한 뒤 ack. 이미 완료된 `message_id` 는 처리 없이 ack |
| 처리 실패 | 처리 함수의 예외만 실패로 계산. 1, 5, 30, 120초 뒤 재전달을 요청하고 5번째 실패에서 `dead` 로 기록한 뒤 재전달 중단 |
| DB 장애 | 트랜잭션을 시작하거나 커밋하지 못한 전달은 실패 횟수에 포함하지 않고 nak |
| 발행 거절 | 다시 보내도 NATS 가 저장하지 않는 행(권한 없음, 크기 초과)은 `failed_at` 을 기록하고 다음 행을 발행. `/health` 가 실패를 반환 |
| 중복 제거 | 발행시 `Nats-Msg-Id` 헤더에 message_id 를 추가. NATS 는 2분 안의 같은 id 를 저장하지 않음 |
| health 검사 | `/health` 는 모든 의존 대상을, `/health/serve` 는 HTTP 요청 처리에 필요한 대상만 검사. NATS 나 SMTP 가 중단되어도 컨테이너는 healthy 를 유지하고 로그인은 동작 |

### 핵심 구현 코드
다른 발송 작업이 같은 스키마의 outbox 를 동시에 발행하지 않도록, 발송 작업은 advisory lock 을 먼저 획득합니다. 연결 실패나 타임아웃은 해당 행에서 중단해 발행 순서를 유지합니다.

```python
async def relay_once(connection, schema, publish, *, batch):
    cursor = await connection.execute(
        "select pg_try_advisory_xact_lock(%s) as locked", (lock_key(f"{schema}.outbox"),)
    )
    row = await cursor.fetchone()
    if row is None or not row["locked"]:
        return Relayed(0, 0, False)          # 다른 발송 작업이 발행 중
    cursor = await connection.execute(
        "select ... from outbox where sent_at is null and failed_at is null order by seq limit %s", (batch,)
    )
    sent, parked = 0, 0
    for row in await cursor.fetchall():
        try:
            await publish(row["subject"], _body(row), str(row["message_id"]))
        except Refused as refusal:             # 다시 보내도 저장되지 않는 행
            await _park(connection, schema, row, refusal.reason)
            parked += 1
            continue
        except Exception:                      # 연결 없음, 타임아웃: 이 행에서 중단
            return Relayed(sent, parked, True)
        await connection.execute("update outbox set sent_at = now() where seq = %s", (row["seq"],))
        sent += 1
    return Relayed(sent, parked, False)
```

### DB 장애 중 받은 명령이 dead 로 기록
**문제점**:
- Postgres 가 느리거나 응답하지 않는 동안 받은 명령이 처리 실패 5회로 `dead` 가 되어 재전달이 중단됐습니다.
- inbox 가 처리 단계의 모든 예외와 타임아웃을 처리 함수의 실패로 기록했기 때문입니다. 처리 함수에 문제가 없는 메시지도 DB 장애가 재전달 5회 동안 이어지면 처리되지 않고 종료됐습니다.

**개선 방안**:
- 예외 분류를 1곳에 두고, DB 장애(연결 실패, 커넥션 풀 대기 초과, statement_timeout, lock_timeout, deadlock, 서버 종료)와 처리 함수의 타임아웃은 실패 횟수에 포함하지 않고 nak 하도록 했습니다.
- 다만 매번 statement_timeout 을 초과하는 메시지는 `dead` 가 되지 않고 끝없이 재전달되므로, 20번째 전달까지만 실패 횟수에서 제외하고 이후의 전달은 처리 실패로 계산하도록 했습니다.

### NATS 비정상 종료 후 새 명령이 전달되지 않음
**문제점**:
- 개발 PC 가 재시작되어 테스트 환경의 NATS 가 정상 종료되지 않았고, 이후 새 명령이 전달되지 않는데 `/health` 는 200 을 반환했습니다.
- NATS 는 stream 의 메시지를 기본 2분 간격으로 디스크에 저장합니다. consumer 의 위치만 저장된 상태로 종료되어, 재시작 후 발행된 새 메시지가 consumer 의 위치보다 작은 순번을 받았습니다.
- health 검사는 consumer 가 존재하는지만 확인했기 때문에 해당 상태를 감지하지 못했습니다.

**개선 방안**:
- health 검사가 consumer 의 순번을 stream 의 마지막 순번과 비교해, 크면 실패를 반환하도록 했습니다.
- stream 과 consumer 를 생성하는 초기화 컨테이너(`nats-init`)가 해당 consumer 를 삭제하고 다시 생성하도록 했습니다. stream 에 남은 명령은 처음부터 다시 전달되고, 이미 처리한 명령은 inbox 가 처리 없이 ack 합니다.
- NATS 설정에 `sync_interval: always` 를 추가해 발행마다 디스크에 저장하도록 했습니다. 발행마다 디스크 쓰기를 기다리므로 처리량은 감소합니다.
- 통합 테스트에서 nats 를 중지하고 stream 의 파일만 이전 시점으로 되돌려 같은 상태를 만든 뒤, 감지와 복구를 확인했습니다.

---

## 크레딧 원장

| 테이블 | 역할 |
|---|---|
| `ledger` | 원장. 행 추가만 허용. `amount` 는 총 잔액 변화, `held_delta` 는 보류 금액 변화 |
| `balances` | 사용자별 총 잔액(`total`)과 보류 금액(`held`). 원장의 트리거만 수정 |
| `credit_lots` | 지급 1회의 크레딧 묶음. 보류시 만료가 빠른 묶음부터 사용 |
| `reservations` | 작업 1개의 보류. held 에서 captured 또는 released 로 1번만 수정 |

```sql
-- 원장의 수정과 삭제를 거절합니다.
create trigger ledger_append_only before update or delete on billing.ledger
  for each row execute function billing.refuse_ledger_change();
create trigger ledger_no_truncate before truncate on billing.ledger
  for each statement execute function billing.refuse_ledger_change();

-- 원장에 추가한 행을 같은 트랜잭션에서 잔액에 반영합니다.
-- billing 계정에는 balances.total, held 의 UPDATE 권한이 없고, 이 함수만 security definer 로 수정합니다.
create trigger ledger_apply after insert on billing.ledger
  for each row execute function billing.apply_ledger_entry();

-- 보류 1개의 확정 또는 해제 원장 행은 1개입니다.
create unique index ledger_settle_once on billing.ledger (reservation_id)
  where kind in ('capture', 'release');
```

![크레딧 사용 내역의 원장 행](./cinetics/ledger-rows.png)
*사용 내역 UI 는 원장 행을 그대로 표시합니다. 보류 행은 총 잔액이 변하지 않고 보류 금액만 변하므로 0.00 으로 표시됩니다.*

- **음수 잔액 거절**: `balances` 에 `check (held >= 0 and total - held >= 0)` 제약이 있어, 잔액을 음수로 만드는 원장 행은 트리거의 UPDATE 가 제약을 위반해 추가되지 않습니다.
- **이중 확정 거절**: 같은 보류를 2번 확정하거나 확정한 뒤 해제하는 요청은 UNIQUE 인덱스가 거절합니다.
- **보류 기한**: 확정도 해제도 되지 않은 보류는 48시간 뒤 60초 간격 작업이 해제합니다. 생성의 최종 기한 24시간보다 길게 설정했습니다.
- **잠금 순서**: 요청 2개가 서로 다른 순서로 행을 잠가 교착 상태가 되는 경우를 막기 위해, 잠금 순서를 Idempotency-Key 의 advisory lock(관리자 지급만), `balances`, `reservations`, `credit_lots`(만료가 빠른 순서)로 고정했습니다. 그래서 사용자 1명의 크레딧 수정은 1개씩 실행됩니다.

### 도메인 DB 계정으로 크레딧 생성 가능
**문제점**:
- 원장의 수정과 삭제는 트리거가 거절했으나, billing 의 DB 계정이 크레딧 묶음의 남은 수량(`credit_lots.remaining`)을 늘리거나 임의 종류의 원장 행을 추가해 크레딧을 만들 수 있었습니다.

**개선 방안**:
- 해당 계정이 추가하는 원장 행의 종류를 `reserve`, `capture`, `release`, `expire`, `restore` 5종으로 제한했습니다 (RLS 의 restrictive 정책).
- 남은 수량을 늘리는 UPDATE 는 트리거가 거절하도록 했습니다.
- 커밋시 실행되는 CONSTRAINT TRIGGER 가 합계 4개를 검증하도록 했습니다 (보류 금액 = 묶음별 보류의 합, 묶음의 보류 금액 = 진행 중인 보류의 합, 총 잔액 = 묶음의 남은 수량의 합, 잔액의 보류 금액 = 묶음의 보류 금액의 합).
- 다만 묶음 1개에 보류가 쌓일수록 보류, 확정, 해제 1건의 비용이 증가합니다.

---

## 결제

결제사는 다른 PG 보다 UX 가 좋았던 토스페이먼츠로 결정했습니다.

| 항목 | 설계 |
|---|---|
| 결제사 호출 위치 | DB 트랜잭션 밖. 자동결제 승인은 최대 60초가 걸리는데 명령 처리 제한은 10초, gateway 의 직접 호출 타임아웃은 5초 |
| 자동결제 | 명령은 결제할 구독을 표시만 하고, billing 의 10초 간격 작업이 승인을 요청 |
| 클라이언트가 응답을 기다리는 승인 | 결제 승인(`/confirm`)과 구독 시작 2개 경로만 gateway 가 120초까지 대기 |
| 결과를 알 수 없는 승인 | 주문을 confirming 으로 두고 503 반환. 같은 orderId(Idempotency-Key)로 130초 뒤 다시 요청 |
| 결제사의 401, 키 오류 | 카드 거절로 처리하지 않고 결과 불명으로 처리. 키 설정이 잘못되어도 구독이 전부 종료되지 않음 |
| 대사 | 1일 1회. confirming 주문부터 최대 500개를 결제 조회 API 로 확정 |
| 환불 웹훅 유실 | 서명 없는 웹훅의 횟수 제한을 위조 요청이 채우면 환불 웹훅이 429 로 유실될 수 있어, 대사가 결제 조회 결과를 기준으로 환불도 반영 |

### 빌링키 발급 대기 중 탈퇴한 사용자의 구독 생성
**문제점**:
- 구독 시작은 결제사의 빌링키 발급(최대 30초)을 기다리는데, 그동안 탈퇴가 완료되면 탈퇴한 사용자의 구독이 생성되어 매월 결제될 수 있었습니다.
- 탈퇴 처리(결제 기록 분리 보관)와 결제 반영의 잠금 순서가 달라 교착 상태가 될 수 있었습니다.

**개선 방안**:
- 구독 시작 트랜잭션이 사용자 advisory lock 을 먼저 획득한 뒤 탈퇴 여부를 확인하고, 탈퇴한 사용자면 발급받은 빌링키를 폐기 대기열에 추가하고 404 를 반환하도록 했습니다.
- 분리 보관의 잠금 순서를 결제 반영과 같은 구독, 주문, 잔액 순서로 통일했습니다.
- 가짜 결제사의 빌링키 발급을 25초 지연시킨 동안 탈퇴하는 통합 테스트를 추가했습니다 (수정 전 201 로 구독 생성, 수정 후 404).

---

## 인프라와 네트워크

### 서버와 메모리 한도
운영 서버는 클라우드 VM 1대(4코어, 23GB)이며, 컨테이너별 메모리 한도의 합은 약 15GB 이고 나머지는 OS 와 배포시의 이미지 빌드가 사용합니다. assembly 는 다운로드한 영상과 합친 영상을 tmpfs 4GB 에 두므로 한도를 5GB 로 정했습니다.

| 컨테이너 | 한도 | 컨테이너 | 한도 |
|---|---|---|---|
| postgres | 4GB | gateway, orchestrator, directing | 각 512MB |
| assembly(FFmpeg) | 5GB | account, billing, scenario, persistence | 각 384MB |
| nats | 1GB | caddy, library, backup | 각 256MB |
| generation | 768MB | scheduler, web | 각 128MB |

### 네트워크 격리

```figure
src: cinetics/fig-network.svg
alt: billing 컨테이너가 연결된 네트워크 3개. billing-internal 에는 gateway 와 postgres, billing-bus 에는 nats, billing-egress 에는 결제사 API 가 연결됩니다
caption: billing 의 예. DB 를 사용하는 도메인 9개를 같은 방식으로 분리해, 다른 도메인의 컨테이너와는 같은 네트워크에 연결되지 않습니다.
```

| 규칙 | 내용 |
|---|---|
| 외부 공개 포트 | caddy 의 80, 443 뿐 |
| 도메인 네트워크 | 도메인마다 gateway, postgres 와 해당 도메인만 연결한 `<도메인>-internal`, nats 와 해당 도메인만 연결한 `<도메인>-bus`. 외부 연결 없음 |
| 외부 연결 | 외부 연결이 필요한 도메인만 `<도메인>-egress` 추가 (account 의 SMTP 등) |
| NATS 권한 | 도메인마다 NATS 계정 1개. 다른 도메인의 subject 발행, stream 과 consumer 삭제 불가 |
| 서브넷 | 모든 네트워크에 /27 서브넷 지정. 사설 대역에서 환경마다 /16 1개를 배정 (운영, 스테이징, 개발, 테스트, 테스트 slot 1 ~ 4) |
| 컨테이너 권한 | root 가 아닌 사용자, 읽기 전용 파일 시스템, 추가 권한 제거 |
| 종료 | `stop_grace_period` 40초. 처리 중인 메시지 1개의 커밋과 ack 를 기다린 뒤 종료. generation 은 640초 |

### 개발 환경과 테스트 환경 동시 실행시 네트워크 생성 실패
**문제점**:
- 개발 환경을 실행한 상태에서 테스트 환경을 시작하면 `all predefined address pools have been fully subnetted` 로 실패했습니다.
- 환경 1개가 네트워크를 11 ~ 13개 생성하는데, Docker 의 기본 주소 범위로는 PC 전체에서 네트워크를 약 31개까지만 생성할 수 있었습니다.

**개선 방안**:
- 모든 네트워크에 `ipam` 으로 /27 서브넷을 지정하고, 환경마다 `NETWORK_PREFIX` 로 /16 1개를 배정해 Docker 기본 범위(`172.17.0.0/16` ~ `172.31.0.0/16`, `192.168.0.0/16`)와 겹치지 않도록 했습니다.
- 모든 네트워크의 서브넷 지정 여부, 환경 내부와 환경간의 중복, Docker 기본 범위와의 중복을 테스트로 검증하도록 했습니다.

### 배포와 CI
- **배포 명령**: `cinetics.sh update` 1개로 실행합니다. `flock` 으로 동시 실행을 막고, 대상 브랜치의 최신 커밋을 받고, DB 를 백업한 뒤(실패시 배포 중단) 컨테이너를 빌드해 시작하고, health 와 핵심 흐름(로그인, 잔액 조회, 파일 목록 조회)을 확인합니다.
- **복구**: 확인에 실패하면 배포 전 커밋으로 되돌려 다시 시작하고 알림을 보냅니다. 작업 기록은 DB, 메시지는 NATS 에 있으므로 컨테이너를 교체해도 진행 중인 작업은 유실되지 않습니다.
- **시작 순서**: nats 가 healthy 가 되면 `nats-init` 이 stream 과 consumer 를 생성하고, 이후 postgres, 도메인별 마이그레이션, 도메인, gateway 순서로 시작합니다.
- **브랜치**: 작업 브랜치, `develop`, `main` 3종이며, `develop` 병합시 스테이징 서버, `main` 병합시 운영 서버에 GitHub Actions 가 배포 명령을 실행하도록 구성했습니다.
- **병합 조건**: 작업 브랜치에서 `develop` 으로는 ruff, pyright, 단위 테스트, 프론트엔드 lint 와 타입 검사, gitleaks 를, `develop` 에서 `main` 으로는 통합 테스트와 의존성 취약점 검사(pip-audit, npm audit)를 통과해야 합니다.
- **테스트 중요도**: 모든 테스트에 HIGH, MEDIUM, LOW 중 1개를 표시하고, 도메인별 통과율이 80% 이상이면서 실패한 테스트에 HIGH, MEDIUM 이 없어야 배포하도록 했습니다.
- **메시지 규약 변경**: 받는 도메인을 먼저, 보내는 도메인을 나중에 교체하도록 배포를 2번으로 분리하고, DB 변경은 직전 버전의 코드가 그대로 동작하는 변경만 허용합니다.

### 첫 시작에서 persistence 의 health 가 최대 30초 동안 503
**문제점**:
- 개발 환경을 처음 시작하면 persistence 의 `/health` 가 consumer 미실행으로 503 을 반환했고, 재시작하면 200 이었습니다.
- `nats-init` 이 모든 서비스가 healthy 가 된 뒤에 실행됐고, 그동안 consumer 의 재시도 간격이 최대값 30초까지 늘어나 consumer 가 생성된 뒤에도 다음 재시도까지 대기했기 때문입니다.

**개선 방안**:
- nats, `nats-init`, 나머지 서비스 순서로 시작하도록 수정했습니다. 배포와 통합 테스트도 같은 함수를 사용합니다.
- 수정 후에는 시작이 끝나고 1초 뒤 `/health` 가 200 을 반환했습니다.

### Linux 에서 마이그레이션이 0개 적용되고 성공으로 종료
**문제점**:
- CI 에서 account 의 테이블이 생성되지 않았는데 마이그레이션 컨테이너의 종료 코드는 0 이었습니다.
- CI 가 마운트한 마이그레이션 폴더를 컨테이너 사용자가 읽을 수 없었는데, `Path.glob` 은 읽을 수 없는 폴더에서 오류 없이 빈 목록을 반환하므로 적용할 파일 0개로 성공 처리됐습니다.
- 개발 PC(Windows)에서는 권한 차이가 없어 발생하지 않았습니다.

**개선 방안**:
- `iterdir()` 로 읽어 권한 오류가 발생하도록 하고, 적용할 파일이 0개면 `ValueError` 를 발생시키도록 수정했습니다.
- 파일을 찾지 못한 경우를 성공으로 처리하지 않도록 했습니다.

### CI 검사 등록 전에 PR 병합
**문제점**:
- `gh pr checks --watch ... | tail -2 && gh pr merge` 를 실행했는데, CI 검사가 아직 등록되지 않아 `gh pr checks` 가 "no checks reported" 를 출력하고 종료했습니다.
- 파이프의 종료 코드는 마지막 명령인 `tail` 의 0 이어서 병합이 실행됐습니다.

**개선 방안**:
- 검사가 등록될 때까지 기다리고, 출력에서 `pass` 를 확인한 뒤 병합 명령을 따로 실행하도록 했습니다.
- 파이프 뒤의 종료 코드로 다음 명령의 실행 여부를 정하지 않도록 했습니다.

---

## 검증

실제 NATS, Postgres, 메일 서버(Mailpit) 컨테이너를 실행하고 장애를 발생시켜 확인했습니다.

### 메시지 전달
account 의 메일 발송 명령으로 확인했으며, 명령 1개를 처리하면 메일 1통을 발송하고 이벤트 1개를 발행합니다.

| 장애 조건 | 결과 |
|---|---|
| postgres 를 일시 중지한 동안 명령이 6회 넘게 전달된 뒤 재개 | 메일 1통, 이벤트 1개, 실패 횟수 0 |
| 메일 서버를 중지하고 재전달 간격을 1초로 설정 | 5회 실패 뒤 `dead` 기록과 `delivery_failed` 이벤트 1개 |
| 메일 발송 중 account 컨테이너를 강제 종료한 뒤 재시작 | 메일 1통 |
| 발행하지 않은 outbox 5행이 있는 상태로 강제 종료 | 재시작 후 순서대로 1번씩 발행 |
| 명령 12개를 발행한 직후 account 를 재시작 | 메일 12통, 이벤트 12개 (유실 0건, 중복 0건) |
| 발행 권한이 없는 subject 의 행 | 해당 행은 발행 대상에서 제외, 뒤의 행은 발행. `/health` 503, `/health/serve` 200 |
| nats 컨테이너와 볼륨을 삭제한 뒤 재생성 | account, gateway 가 healthy 를 유지하고 가입, 로그인이 동작. nats 복구 후 outbox 와 명령이 처리됨 |

### 생성 작업 복구
생성 작업을 단계 1개에서 멈춘 상태로 컨테이너 1개를 중단하고, 재시작 후 작업의 결과와 원장을 확인했습니다. 중단 대상은 orchestrator, generation, billing, persistence, nats(강제 종료)와 postgres(15초 일시 중지) 6종입니다.

| 중단한 단계 | 결과 (대상 6종 모두) |
|---|---|
| reserve, generating, store, capture | 작업 성공, 크레딧 1번 차감 (원장의 capture 행 1개) |
| release | 작업 실패, 차감 없음 (원장의 capture 행 0개) |

### 테스트 환경의 postgres 강제 종료로 모든 데이터 삭제
**문제점**:
- 복구 테스트에서 postgres 를 강제 종료한 뒤 재시작하니 모든 도메인이 `password authentication failed` 로 unhealthy 가 됐습니다.
- 테스트 환경의 postgres 는 데이터를 tmpfs 에 저장하므로, 컨테이너가 종료되면 DB 계정과 스키마가 전부 삭제되기 때문입니다.

**개선 방안**:
- postgres 는 강제 종료 대신 15초 동안 일시 중지(`pause`)하도록 테스트를 수정했습니다 (DB 트랜잭션 제한 시간 4초보다 김).

### 연출 엔진 이전
연출 엔진(컷 분할과 연출을 판단하는 코드)은 별도 컨테이너로 두지 않고, 기존 저장소에서 지시문, 기준, 채점 문서와 응답 형식 검사, 점수 계산, 합격 판정 코드만 directing 도메인으로 이전했습니다. 순서 실행은 orchestrator, 모델 호출은 generation 이 담당하므로 기존 엔진의 순서 실행, 모델 호출, 웹 서버, Java 연결부는 이전하지 않았습니다. 엔진을 그대로 두면 진행 기록과 호출 한도가 2곳으로 분리되기 때문입니다.

이전한 코드가 원본과 같은 판정을 하는지 확인하기 위해, 모델 답변 사례 47개(정상, JSON 오류, 재작업, 치명 위반, 총점 82.9 이지만 영역 하한 미달로 불합격 등)를 작성해 원본 함수와 이전한 함수의 결과를 비교했고 47개 모두 일치했습니다. 다만 사례는 직접 작성한 답변이며, 실제 모델이 생성한 답변은 포함하지 못했습니다.

---

## 회고

### 기술적 배운 점
- **최소 1회 전달을 전제로 설계**: 메시지 브로커는 같은 메시지를 2번 전달할 수 있고, 컨테이너는 DB 커밋과 발행 사이에 종료될 수 있다는 것을 전제로 설계해야 함을 배웠습니다. outbox, inbox 와 message_id 로 두 경우를 처리했고, 실제 컨테이너를 강제 종료해 메일이 1통만 발송되는 것을 확인했습니다.
- **외부 웹훅은 알림으로만 사용**: 웹훅 본문을 그대로 반영하면 중복, 순서 변경, 위조를 각각 따로 막아야 하지만, 공급사 조회 API 의 현재 상태를 기준으로 하면 3가지 경우가 결과에 영향을 주지 않는다는 것을 이해했습니다.
- **돈은 DB 제약으로 검증**: 크레딧 잔액을 앱 코드에서 계산하면 동시 요청에서 어긋날 수 있으므로, 트리거, CHECK 제약, UNIQUE 인덱스로 이중 차감과 음수 잔액을 DB 가 거절하도록 했습니다. 앱이 사용하는 DB 계정의 권한까지 제한해야 한다는 것도 배웠습니다.
- **오류 없이 끝난 실패**: 읽을 수 없는 폴더의 빈 목록, 파이프의 종료 코드, 명령이 전달되지 않는데 200 을 반환한 health 처럼, 오류 없이 성공으로 끝나는 실패가 가장 늦게 발견된다는 것을 직접 경험했습니다.
- **기한은 상대 도메인 기준으로**: 재전송 간격과 단계의 기한은 받는 도메인의 재전달 시간, 작업 시간보다 길어야 한다는 것을 배웠습니다.

### 한계
- **외부 서비스 미검증**: AI 생성 공급사와 결제사는 가짜 서버로, 객체 저장소는 S3 규격 서버 컨테이너로만 검증했고, 실제 서비스에는 요청하지 못했습니다. 브라우저 직접 업로드의 CORS 도 확인하지 못했습니다.
- **배포 미실행**: 배포 SSH 키와 DNS 가 준비되지 않아, 스테이징 서버 자동 배포와 배포 명령을 서버에서 실행하지 못했습니다.
- **postgres 강제 종료**: 테스트 환경에서는 일시 중지로만 확인했고, 강제 종료 뒤의 복구는 검증하지 못했습니다.
- **유실된 명령의 재발행**: stream 에서 유실된 명령은 보낸 도메인의 outbox 에 7일 동안 남아 있으나, 다시 발행하는 도구는 만들지 못했습니다.

### 향후 계획
1. **스테이징 서버 배포**: `develop` 병합시의 자동 배포와 복구 절차를 서버에서 확인
2. **실제 외부 서비스 연결**: 실제 AI 생성 공급사, 결제사, 객체 저장소와 브라우저 직접 업로드(CORS) 검증
3. **postgres 강제 종료 복구**: 데이터를 볼륨에 저장하는 환경에서 강제 종료 뒤의 복구 검증

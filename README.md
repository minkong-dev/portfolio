# 김민규

> 모르는 것을 못하는 것으로 두는건, 엔지니어답지 못하다고 생각합니다.

- **Email**: minkyu010521@gmail.com
- **GitHub**: [minkong-dev](https://github.com/minkong-dev)

## 경력

| 기간 | 소속 | 내용 |
|---|---|---|
| 2026.06 ~ 현재 | 조이컴퍼니<br>개발자 | 공항 활주로 관제 보조 소프트웨어와 하드웨어를 설계 및 구현하였고, 사내 GPU 서버 인프라 구축 및 AI 영상 생성 SaaS의 실서비스화를 진행했습니다. |
| 2026.01 ~ 2026.05 | 엠트리센<br>솔루션운영본부 / 데이터분석파트 / 주임연구원 | 파편화된 고객사 DB를 Websocket을 통해 수집하여 중앙 DB를 구축하였습니다. 수집한 데이터를 통해 기존 수작업이었던 판정 분석 및 통계 산출과, 외부용역 실적 관리를 자동화하였습니다. |
| 2025.08 ~ 2026.01 | 엠트리센<br>AI LAB / MLOps Team / 학습근로자 | 현장에서 수집된 모돈 분만 감지 모델의 학습 데이터를 전처리하고, 명확한 기준을 세워 라벨링을 진행해 모델학습 품질을 높였습니다. 라벨링 툴을 구현하여 장시간 소요되는 라벨링 속도를 개선하였습니다. |

## 프로젝트

프로젝트 이름을 누르면 상세 문서로 이동합니다.

### MAIN

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [Asterix](src/content/projects/asterix.md) | 2026.06 ~ 2026.12 | 공항 활주로 관제 보조 소프트웨어. 서비스 아키텍처, 서버 OS 세팅, 입력 회로(PCB) 설계와 발주, 현장 설치까지 담당 |

### INFRA

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [BEMUI](src/content/projects/bemui.md) | 2026.11.02 ~ 2026.11.24 | 사내 GPU 서버 2대를 같은 세팅 파일로 구성하고, 영상 생성, 코드 편집, AI 에이전트 대화를 웹페이지 1개에서 사용하도록 만든 사내 작업 환경 |

### WEB

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [Banblit](src/content/projects/banblit.md) | 2026.07 ~ 2026.11 | 멤버가 합주에 참여할 수 없는 시간만 등록하면 공용 합주실 일정을 자동으로 배정하는 서비스. 배정은 CP-SAT solver 로 계산하고, 서버 1대에 Docker Compose 로 배포해 운영 |
| [Cinetics](src/content/projects/cinetics.md) | 2026.12.07 ~ 2026.12.18 | 대본과 인물 자료로 AI 영상을 생성하고 크레딧으로 결제하는 서비스의 서버. Java, Python 혼재 데모 서버를 Python, FastAPI 기반 MSA(도메인 11개)로 다시 설계하고 구현 |

### AX

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [FIO](src/content/projects/fio.md) | 2026.08 ~ 2026.10 | Claude Code 의 하네스(규칙, 스킬, 훅, 에이전트)를 저장소 1개에 모아 두고, 어느 PC 와 어느 프로젝트에서든 링크로 같은 작업 방식을 적용하는 패키지 |

### ML

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [분만 자돈 트래킹과 룰베이스 카운트](src/content/projects/tracking.md) | 재실험 2026.12 | 분만 자돈 수를 카운트하기 위해 DeepSORT 트래킹을 시도한 뒤, 프레임별 탐지 결과를 도메인 규칙으로 판정하는 룰베이스 후처리로 전환한 과정 |
| [동물 분류 멀티헤드 CNN](src/content/projects/classifier.md) | 5~7일 | 동물 10종을 분류하고, 돼지로 판단되면 품종 5종을 추가로 분류하는 멀티헤드 모델 |

### DATA

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [분만 감지 YOLO 라벨링 가이드](src/content/projects/guide.md) | 5~7일 | 돼지 분만 단계를 Bounding Box 로 라벨링하는 기준. 스톨에 폐색된 경우의 라벨링 여부와 수평바 형태 9종의 라벨링 기준을 정의 |

### TOOLS

| 프로젝트 | 기간 | 내용 |
|---|---|---|
| [분만사 데이터 수집기](src/content/projects/collector.md) | 5~7일 | 농장마다 흩어져 있던 분만사 모니터링 데이터를 Socket.IO 로 수집해 중앙 DB 1개에 저장하는 수집기와 판정 분석 툴 |
| [분만 모니터링 통합 관리 툴](src/content/projects/mades.md) | 2026 | 데이터 수집, 분만 판정 분석, 통계, 근무표를 SQLite 파일 1개를 공유하는 PyQt5 데스크탑 GUI 로 통합 |
| [학습 데이터 취득 툴](src/content/projects/acq.md) | 5~7일 | 분만 영상을 재생하면서 YOLO 추론 결과를 확인하고, 클래스 키 입력으로 프레임 이미지와 YOLO 라벨을 저장하는 툴 |
| [RADIO LABELING TOOL](src/content/projects/radio.md) | 2026.10 | 관제 교신 녹음을 들으면서 STT 초안을 수정하고, 청취불가 구간을 키 2번으로 표시하는 데스크탑 라벨링 툴 |
| [SAM2 세그먼테이션 라벨링 툴](src/content/projects/sam2.md) | 5~7일 | 스톨 영역을 SAM2 로 마스킹해 YOLO Segmentation, SegMAN, JSON 3가지 포맷으로 저장하는 라벨링 툴 |
| [분만 영상 어노테이션 툴](src/content/projects/video-label.md) | 5~7일 | 분만 구간과 상태값 7종을 프레임 단위로 마킹해 CSV 로 저장하는 어노테이션 툴 |

## 사이트 실행

```bash
npm install
npm run dev
```

사이트의 구조, 문서 추가 방법, 테스트는 [docs/site.md](docs/site.md) 에 있습니다.

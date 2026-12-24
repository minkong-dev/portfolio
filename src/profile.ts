// 메인 페이지의 내용입니다. 이름, 소개, 연락처, 프로젝트 분야, 경력을 여기서 수정합니다.
// 사진은 src/assets/profile.jpg (png, webp 도 가능) 파일을 넣으면 첫 구역에 표시됩니다.

export const PROFILE = {
  name: '김민규',
  intro: '모르는 것을 못하는 것으로 두는 건, 엔지니어답지 못하다고 생각합니다.',
  email: 'minkyu010521@gmail.com',
  github: 'minkong-dev',
};

// 프로젝트 분야입니다. 적은 순서대로 메인 페이지에 표시합니다. 문서 frontmatter 의 category 에 key 를 적습니다.
export const CATEGORIES = {
  main: { name: 'MAIN' },
  infra: { name: 'INFRA' },
  web: { name: 'WEB' },
  ax: { name: 'AX' },
  ml: { name: 'ML' },
  data: { name: 'DATA' },
  tools: { name: 'TOOLS' },
} as const;

// 경력입니다. 최근 순서로 적습니다.
export const CAREER = [
  {
    period: '2026.06 ~ 현재',
    org: '조이컴퍼니',
    role: '개발자',
    note: '공항 활주로 관제 보조 소프트웨어와 하드웨어를 설계 및 구현하였고, \n사내 GPU 서버 인프라 구축 및 AI 영상 생성 SaaS의 실서비스화를 진행했습니다.',
  },
  {
    period: '2026.01 ~ 2026.05',
    org: '엠트리센',
    role: '솔루션운영본부 / 데이터분석파트 / 주임연구원',
    note: '파편화된 고객사 DB를 WebSocket을 통해 수집하여 중앙 DB를 구축하였습니다. \n수집한 데이터를 통해 기존 수작업이었던 판정 분석 및 통계 산출과, \n외부용역 실적 관리를 자동화하였습니다.'
  },
  {
    period: '2025.08 ~ 2026.01',
    org: '엠트리센',
    role: 'AI LAB / MLOps Team / 학습근로자',
    note: '현장에서 수집된 모돈 분만 감지 모델의 학습 데이터를 전처리하고, \n명확한 기준을 세워 라벨링을 진행해 모델학습 품질을 높였습니다. \n 라벨링 툴을 구현하여 장시간 소요되는 라벨링 속도를 개선하였습니다.'
  },
];

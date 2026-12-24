// 메인 페이지의 내용입니다. 이름, 소개, 연락처, 프로젝트 분야, 경력을 여기서 수정합니다.
// 사진은 src/assets/profile.jpg (png, webp 도 가능) 파일을 넣으면 첫 구역에 표시됩니다.

export const PROFILE = {
  name: '김민규',
  intro: '개발자가 1명인 회사에서 관제 무전 전사 시스템을 입력 회로부터 서버까지 만들어 현장에 설치했습니다.',
  email: 'minkyu010521@gmail.com',
  github: 'minkong-dev',
};

// 프로젝트 분야입니다. 적은 순서대로 메인 페이지에 표시합니다. 문서 frontmatter 의 category 에 key 를 적습니다.
export const CATEGORIES = {
  infra: { name: 'INFRA' },
  web: { name: 'WEB' },
  ax: { name: 'AX' },
  ml: { name: 'ML' },
  data: { name: 'DATA' },
} as const;

// 경력입니다. 최근 순서로 적습니다. projects 는 그 기간에 한 프로젝트 문서의 이름(확장자 제외)입니다.
export const CAREER = [
  {
    period: '2026.06 ~ 현재',
    org: '현 직장',
    role: '개발자',
    note: '개발자가 1명인 회사에서 관제 무전 전사 시스템, AI 영상 생성 서비스의 서버, 사내 GPU 서버 환경을 설계하고 개발했습니다.',
    projects: ['asterix', 'cinetics', 'bemui', 'radio'],
  },
  {
    period: '2026.01 ~ 2026.05',
    org: '엠트리센',
    role: '솔루션검증/데이터분석파트 주임연구원',
    note: '농장별 분만사 모니터링 데이터를 중앙 DB 로 수집하고, 수집, 판정 분석, 통계를 데스크탑 툴 1개로 통합했습니다.',
    projects: ['collector', 'mades'],
  },
  {
    period: '2025.08 ~ 2026.01',
    org: '엠트리센',
    role: 'MLOps 인턴 (정규직 전환)',
    note: '돼지 분만 감지 모델의 데이터 수집, 라벨링, 학습을 맡았습니다.',
    projects: ['tracking', 'classifier', 'sam2', 'acq', 'video-label', 'guide'],
  },
];

// 가릴 영역(hide)은 [x, y, 폭, 높이] 이고 원본 픽셀 기준입니다.
// Asterix 는 공항을 알 수 있는 글자(지명, 활주로 번호, 주파수, 콜사인)와 실제 교신 전사를 가립니다.
// 사용자 폴더 아래의 원본은 사용자 이름을 파일에 적지 않도록 homedir() 로 경로를 만듭니다.
import { homedir } from 'node:os';
const HOME = homedir().replaceAll('\\', '/');
const AX = HOME + '/Desktop/PoC_Asterix/docs/_gen/runbook/shots/';
const CI = HOME + '/Desktop/Studio_Cinetics_workspace/';

// Banblit 은 seed 데이터(가상 인물)로 띄운 화면입니다. 원본은 2880px 이고 1920px 로 줄입니다.
const BB = 'D:/portfolio-lab/repos/Banblit/docs/portfolio/shots/';
const BANBLIT = ['week', 'month', 'all', 'book', 'day-timeline', 'assignment', 'assignment-full', 'periods', 'period-dialog', 'unavailable', 'team-edit', 'reservations']
  .map((n) => ({ src: BB + n + '.png', out: `banblit/${n}.png`, width: 1920 }));
// 문서 본문용. 글자가 읽히도록 화면의 해당 영역만 자릅니다. crop 은 원본(2880px) 좌표입니다.
const BANBLIT_DETAIL = [
  { name: 'assign-calendar', src: 'assignment-full', crop: [440, 100, 2440, 1660] },
  { name: 'assign-result', src: 'assignment-full', crop: [440, 1750, 1900, 1380] },
  { name: 'unavailable-list', src: 'unavailable', crop: [470, 140, 2390, 1270] },
  { name: 'unavailable-dialog', src: 'day-timeline', crop: [100, 60, 2680, 1700] },
  { name: 'period-form', src: 'period-dialog', crop: [860, 56, 1160, 1700] },
  { name: 'team-form', src: 'team-edit', crop: [860, 56, 1160, 1700] },
  { name: 'book-calendar', src: 'book', crop: [460, 140, 1780, 1640] },
  { name: 'week-calendar', src: 'week', crop: [470, 140, 1770, 1640] },
].map((j) => ({ src: BB + j.src + '.png', out: `banblit/${j.name}.png`, crop: j.crop, width: 1600 }));

// RADIO LABELING TOOL 은 가상 교신 문장으로 만든 음성 파일을 넣고 실행한 화면입니다. 아래쪽의 로컬 저장 경로는 잘라냅니다.
const RL = 'D:/portfolio-lab/tools-capture/out/radio-label/';
const RADIO = ['01_waveform_playing', '02_terms_search_tooltip', '03_wrong_word_selected', '04_corrected_done']
  .map((n) => ({ src: RL + n + '.png', out: `radio/${n.slice(3)}.png`, crop: [0, 0, 2679, 1240], width: 1920 }));

// Cinetics 는 가짜 공급사(fake provider)를 붙인 개발 환경의 화면입니다. 요금제 화면은 쓰지 않습니다.
const CINETICS = [
  { src: CI + 'demo/demo-3-ledger.png', out: 'cinetics/ledger.png', crop: [0, 0, 1440, 940] },
  { src: CI + 'demo/demo-3-ledger.png', out: 'cinetics/ledger-rows.png', crop: [100, 420, 1240, 580] },
  { src: CI + 'shots/v3-gaps/08b-dock-result-v3.png', out: 'cinetics/generate.png' },
  { src: CI + 'shots/v3-gaps/07-video-editor-v3.png', out: 'cinetics/editor.png' },
  { src: CI + 'shots/v3-gaps/06b-scenario-episodes-v3.png', out: 'cinetics/scenario.png' },
];

export const JOBS = [
  ...BANBLIT,
  ...BANBLIT_DETAIL,
  ...CINETICS,
  ...RADIO,
  // SAM2 도구는 Wikimedia Commons 의 public domain 사진(Lactation Sow.JPG)을 넣고 실행한 화면입니다.
  { src: 'D:/portfolio-lab/tools-capture/work/sam2/probe1_stall/05_stall_001_click3_left.png', out: 'sam2/tool-stall.png' },
  { src: 'D:/portfolio-lab/tools-capture/work/sam2/check_stall/yolo_check_stall_001.png', out: 'sam2/label-check-stall.png' },
  { src: 'D:/portfolio-lab/tools-capture/out/video-label/09_after_key_X_composite.png', out: 'video-label/tool.png' },
  { src: 'D:/portfolio-lab/tools-capture/out/video-label/03_playing_panel.png', out: 'video-label/panel.png' },
  { src: 'D:/portfolio-lab/tools-capture/out/asquisition/first_screen_1280x720.png', out: 'acq/first-screen.png' },
  { src: AX + 'alerts.png', out: 'asterix/alerts.png', crop: [0, 0, 1600, 660], hide: [[700, 294, 64, 286]] },
  { src: AX + 'flight-log.png', out: 'asterix/flight-log.png', crop: [0, 0, 1600, 520], hide: [[1210, 328, 96, 162], [1420, 328, 50, 162]] },
  { src: AX + 'admin-모듈.png', out: 'asterix/modules.png', crop: [0, 0, 960, 810] },
  { src: AX + 'admin-백업.png', out: 'asterix/backup.png', crop: [0, 0, 960, 400] },
  { src: AX + 'admin-로그.png', out: 'asterix/log.png', crop: [0, 0, 960, 770], hide: [[484, 246, 310, 18]] },
  { src: AX + 'admin-감사기록.png', out: 'asterix/audit.png', crop: [0, 0, 960, 640], hide: [[636, 196, 76, 444]] },
  { src: AX + 'settings-조정수치.png', out: 'asterix/settings.png', crop: [0, 0, 1600, 860] },
  { src: AX + 'ask.png', out: 'asterix/ask.png', crop: [0, 0, 1600, 860] },
];

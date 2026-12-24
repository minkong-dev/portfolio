// 메인 페이지 카드의 스택 로고입니다. 문서 frontmatter 의 stack 에 종류별로 적은 이름을 simple-icons 의 로고 이름으로 바꿉니다.
// 표에 없는 이름은 로고 없이 이름만 표시합니다. 로고가 있는 새 스택을 쓰면 여기에 1줄을 추가합니다.
import * as icons from 'simple-icons';

export const LOGOS: Record<string, string> = {
  Python: 'python',
  'Python 표준 라이브러리': 'python',
  'Node.js': 'nodedotjs',
  'POSIX sh': 'gnubash',
  FastAPI: 'fastapi',
  NATS: 'natsdotio',
  'NATS JetStream': 'natsdotio',
  PostgreSQL: 'postgresql',
  SQLite: 'sqlite',
  'python-socketio': 'socketdotio',
  Caddy: 'caddy',
  Docker: 'docker',
  'Docker Compose': 'docker',
  Ubuntu: 'ubuntu',
  'Ubuntu 24.04': 'ubuntu',
  'NVIDIA Container Toolkit': 'nvidia',
  PyTorch: 'pytorch',
  TorchVision: 'pytorch',
  YOLO: 'yolo',
  'Ultralytics YOLO11': 'ultralytics',
  SAM2: 'meta',
  'SAM 2.1': 'meta',
  OWLv2: 'google',
  'EfficientNet-B0': 'google',
  OpenCV: 'opencv',
  'Claude Code': 'claude',
  Triton: 'nvidia',
  'Triton Inference Server': 'nvidia',
  vLLM: 'vllm',
  'Qwen3.5-9B': 'qwen',
  React: 'react',
  Electron: 'electron',
  PyQt5: 'qt',
  Tkinter: 'python',
  RP2040: 'raspberrypi',
  'Git hooks': 'git',
  Obsidian: 'obsidian',
  pandas: 'pandas',
  'undetected-chromedriver': 'selenium',
  'OR-Tools CP-SAT': 'google',
};

const BY_SLUG = new Map(Object.values(icons).filter((i) => i && typeof i === 'object' && 'slug' in i).map((i) => [i.slug, i]));
const INK = '#14171A';
// 흰 배경에서 보이지 않는 밝은 로고 색은 본문 글자색으로 바꿉니다.
const LIGHT = 0.72;
const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => sum + (k * parseInt(hex.slice(i * 2, i * 2 + 2), 16)) / 255, 0);

/** 스택 이름 1개의 로고입니다. 표에 없는 이름은 path 가 빈 값입니다. */
export function logo(name: string): { name: string; path: string; color: string } {
  const icon = BY_SLUG.get(LOGOS[name] ?? '');
  if (!icon) return { name, path: '', color: INK };
  return { name, path: icon.path, color: luminance(icon.hex) > LIGHT ? INK : `#${icon.hex}` };
}

/** 문서의 stack(종류별 이름 목록)을 적은 순서대로 로고 묶음으로 바꿉니다. */
export const logoGroups = (stack: Record<string, readonly string[]>) => Object.entries(stack).map(([group, names]) => ({ group, items: names.map(logo) }));

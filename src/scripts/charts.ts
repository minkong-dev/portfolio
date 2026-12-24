// 차트를 그립니다. 그릴 내용은 빌드 시점에 src/md/charts.mjs 가 .plot 의 data-chart(JSON)에 넣어 둔 ECharts option 입니다.
// 이 파일은 차트가 있는 페이지에서만 내려받습니다(enhance.ts 의 동적 import). ECharts 는 쓰는 차트와 부품만 등록합니다.
import { init, use } from 'echarts/core';
import { BarChart, HeatmapChart, LineChart } from 'echarts/charts';
import { GridComponent, MarkLineComponent, MarkPointComponent, TitleComponent, TooltipComponent, VisualMapPiecewiseComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import { showFallback } from './plot-fallback.ts';

use([BarChart, HeatmapChart, LineChart, GridComponent, MarkLineComponent, MarkPointComponent, TitleComponent, TooltipComponent, VisualMapPiecewiseComponent, CanvasRenderer]);

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Dict = { [key: string]: Json };
type Option = Record<string, unknown>;
// 폭을 잴 글자 1개: 글자, 크기(px), 굵기
type Measure = [text: string, size: number, weight: number];
type Cols = { left: number; gap: number; right: number[] };
type Cfg = { option: Dict; narrow?: Dict; w?: Record<string, Measure[]>; cols?: Dict; min?: Json[] };
// ECharts 가 formatter 에 전달하는 값 중 쓰는 항목입니다.
type Param = { name: string; seriesIndex?: number; seriesName?: string; seriesType?: string; color?: unknown; data?: unknown };
export type Ctx = { color: (name: string) => string; width: (set: string) => number; fn: (spec: Dict) => unknown };

const COLOR_KEYS = new Set(['color', 'borderColor', 'backgroundColor']);
const CSS_VAR = /^var\((--[\w-]+)\)$/;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
/** 그림에 쓰는 글자 굵기입니다. 이 굵기의 글꼴 파일만 미리 불러오므로 charts.mjs 는 다른 굵기를 쓰지 않습니다. */
export const FONT_WEIGHTS = [400, 600];
// viewport 에서 이만큼(px) 떨어진 차트부터 미리 그립니다.
const NEAR = 120;
// tooltip 과 가리킨 곳 사이, tooltip 과 viewport 끝 사이의 간격(px)
const TIP_GAP = 14, TIP_EDGE = 8;

const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const hasId = (v: Json): v is Dict => isDict(v) && typeof v.id === 'string';
const numberOr = (v: Json | undefined, fallback: number) => (typeof v === 'number' ? v : fallback);

/** data-chart 의 placeholder(색, 글자 폭, 함수)를 실제 값으로 바꾼 새 객체를 반환합니다. key 는 값이 놓인 항목의 이름입니다. */
export function hydrate(node: Json, ctx: Ctx, key = ''): unknown {
  if (typeof node === 'string') {
    // 색은 색을 받는 항목에서만 바꿉니다. 문서에서 온 글자가 색 표기와 같아도 바꾸지 않습니다.
    const css = COLOR_KEYS.has(key) ? CSS_VAR.exec(node) : null;
    return css ? ctx.color(css[1]) : node;
  }
  if (Array.isArray(node)) return node.map((v) => hydrate(v, ctx, key));
  if (!isDict(node)) return node;
  if (typeof node.$w === 'string') return Math.max(ctx.width(node.$w) + numberOr(node.pad, 0), numberOr(node.min, -Infinity)) * numberOr(node.k, 1);
  if (typeof node.$fn === 'string') return ctx.fn(node);
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, hydrate(v, ctx, k)]));
}

/** 폭이 좁을 때 덮어쓸 값(patch)을 합친 새 option 을 반환합니다. id 가 있는 배열(series)은 같은 id 끼리 합치고, 그 밖의 배열은 통째로 바꿉니다. */
function merge(base: Json, patch: Json): Json {
  if (Array.isArray(base) && Array.isArray(patch) && patch.every(hasId)) {
    return base.map((item) => {
      const same = hasId(item) ? patch.find((p) => hasId(p) && p.id === item.id) : undefined;
      return same ? merge(item, same) : item;
    });
  }
  if (isDict(base) && isDict(patch)) return { ...base, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, k in base ? merge(base[k], v) : v])) };
  return patch;
}

// 글자 폭을 페이지의 글꼴로 잽니다. 묶음마다 가장 넓은 글자의 폭(px)을 반환합니다.
function measurer(sets: Record<string, Measure[]>, family: string): (name: string) => number {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) throw new Error('canvas 의 2d context 를 만들지 못했습니다');
  const cache = new Map<string, number>();
  return (name) => {
    const hit = cache.get(name);
    if (hit !== undefined) return hit;
    if (!sets[name]) throw new Error(`폭을 잴 글자 묶음이 없습니다: ${name}`);
    const widths = sets[name].map(([text, size, weight]) => {
      pen.font = `${weight} ${size}px ${family}`;
      return pen.measureText(text).width;
    });
    const width = Math.ceil(Math.max(0, ...widths));
    cache.set(name, width);
    return width;
  };
}

function cssColor(css: CSSStyleDeclaration, name: string): string {
  const value = css.getPropertyValue(name).trim();
  if (!value) throw new Error(`CSS 변수가 없습니다: ${name}`);
  return value;
}

function el(tag: string, className = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}

// tooltip 1줄: 색 표시, 값(굵게), 이름. 문서에서 온 글자이므로 textContent 로만 넣습니다.
function tipRow(key: HTMLElement, value: string, name: string): HTMLElement {
  const row = el('div', 'r');
  row.append(key);
  if (value) row.append(el('b', '', value));
  if (name) row.append(el('span', '', name));
  return row;
}

// 값 tooltip. 첫 줄은 가리킨 대상의 이름, 그다음은 계열마다 1줄, 마지막은 기준선(foot)입니다. 값이 없으면 빈 글자를 반환해 tooltip 을 숨깁니다(chart.css).
function tip(raw: Param | Param[], foot: [string, string][]): HTMLElement | string {
  // ECharts 는 가리킨 축의 계열을 먼저 전달하므로(지표별 막대 묶음), 문서에 적은 계열 순서로 다시 놓습니다.
  const items = [raw]
    .flat()
    .flatMap((p) => (isDict(p.data) && typeof p.data.tip === 'string' ? [{ p, data: p.data, tip: p.data.tip }] : []))
    .sort((a, b) => (a.p.seriesIndex ?? 0) - (b.p.seriesIndex ?? 0));
  if (!items.length) return '';
  const head = String(items[0].data.head ?? items[0].p.name);
  const box = el('div');
  box.append(el('div', 'h', head));
  for (const { p, tip: value } of items) {
    const key = el('i', p.seriesType === 'line' ? 'ln' : '');
    key.style.background = typeof p.color === 'string' ? p.color : '';
    // 이름을 지정하지 않은 계열은 ECharts 가 만든 이름(\0 포함)이 오므로 적지 않습니다.
    const name = !p.seriesName || p.seriesName.includes('\0') || p.seriesName === head ? '' : p.seriesName;
    box.append(tipRow(key, value, name));
  }
  for (const [value, label] of foot) box.append(tipRow(el('i', 'ref'), value, label));
  return box;
}

// tooltip 은 가리킨 곳의 오른쪽 아래에 두고, viewport 밖으로 나가면 반대쪽에 둡니다. 반환값은 그림의 왼쪽 위를 기준으로 한 위치입니다.
const place = (plot: HTMLElement) => (point: number[], _params: unknown, _dom: unknown, _rect: unknown, size: { contentSize: number[] }) => {
  const box = plot.getBoundingClientRect();
  const [w, h] = size.contentSize;
  const x = box.left + point[0] + TIP_GAP + w > innerWidth - TIP_EDGE ? point[0] - w - TIP_GAP : point[0] + TIP_GAP;
  const y = box.top + point[1] + TIP_GAP + h > innerHeight - TIP_EDGE ? point[1] - h - TIP_GAP : point[1] + TIP_GAP;
  return [Math.max(TIP_EDGE - box.left, x), Math.max(TIP_EDGE - box.top, y)];
};

// { $fn } placeholder 를 ECharts 의 formatter 함수로 바꿉니다.
function makeFn(spec: Dict): unknown {
  switch (spec.$fn) {
    case 'text':
      return (p: Param) => (isDict(p.data) ? (p.data.text ?? '') : '');
    case 'lit':
      return () => spec.v;
    case 'pick':
      return (_value: unknown, index: number) => (Array.isArray(spec.list) ? (spec.list[index] ?? '') : '');
    case 'tip':
      return (raw: Param | Param[]) => tip(raw, (spec.foot ?? []) as [string, string][]);
    default:
      throw new Error(`알 수 없는 함수 placeholder 입니다: ${String(spec.$fn)}`);
  }
}

// 지표별 막대 묶음(grid)의 가로 위치. 왼쪽에 행 이름의 자리를 두고 남은 폭을 열 수로 나눕니다. 열마다 오른쪽에 값 글자의 자리를 남깁니다.
function placeCols(option: Option, cols: Cols, total: number): Option {
  const n = cols.right.length;
  const each = (total - cols.left - cols.gap * (n - 1)) / n;
  const left = (i: number) => Math.round(cols.left + i * (each + cols.gap));
  return {
    ...option,
    grid: (option.grid as Option[]).map((g, i) => ({ ...g, left: left(i), width: Math.max(1, Math.round(each - cols.right[i])) })),
    title: (option.title as Option[]).map((t, i) => ({ ...t, left: left(i) })),
  };
}

const isNarrow = (css: CSSStyleDeclaration) => css.getPropertyValue('--narrow').trim() === '1';

// placeholder 를 채운 option. 글꼴은 페이지의 글꼴을 쓰고, 움직임 줄이기를 켠 사용자와 인쇄(animate 가 false)에는 움직임 없이 그립니다.
function buildOption(plot: HTMLElement, cfg: Cfg, ctx: Ctx, css: CSSStyleDeclaration, family: string, animate: boolean): Option {
  const option = hydrate(isNarrow(css) && cfg.narrow ? merge(cfg.option, cfg.narrow) : cfg.option, ctx) as Option;
  const placed = cfg.cols ? placeCols(option, hydrate(cfg.cols, ctx) as Cols, plot.clientWidth) : option;
  return {
    animation: animate && !matchMedia(REDUCED_MOTION).matches,
    animationDuration: 600,
    animationEasing: 'cubicOut',
    textStyle: { fontFamily: family },
    ...placed,
    tooltip: { appendTo: document.body, className: 'viz-tip', transitionDuration: 0, position: place(plot), ...(placed.tooltip as Option) },
  };
}

function draw(plot: HTMLElement, family: string, animate: boolean): void {
  const cfg = JSON.parse(plot.dataset.chart ?? '') as Cfg;
  const css = getComputedStyle(plot);
  const ctx: Ctx = { color: (name) => cssColor(css, name), width: measurer(cfg.w ?? {}, family), fn: makeFn };
  // 최소 폭은 그리기 전에 정합니다. ECharts 가 그림 자리의 크기를 읽어 canvas 를 만들기 때문입니다.
  if (cfg.min) plot.style.minWidth = `${(hydrate(cfg.min, ctx) as number[]).reduce((a, b) => a + b, 0)}px`;
  const chart = init(plot, null, { renderer: 'canvas' });
  chart.setOption(buildOption(plot, cfg, ctx, css, family, animate));
  // 인쇄할 때는 canvas 를 다시 그리지 않고 그려 둔 그림을 인쇄 폭에 맞춰 줄이므로(chart.css), 그린 크기의 가로세로 비율을 적어 둡니다.
  const keepRatio = () => plot.style.setProperty('--ar', `${plot.clientWidth} / ${plot.clientHeight}`);
  keepRatio();
  // 좁은 폭용 배치로 바뀌거나 열의 가로 위치가 달라지면 option 을 다시 만들고, 그 밖에는 크기만 맞춥니다.
  const layout = () => `${isNarrow(css)}|${cfg.cols ? plot.clientWidth : ''}`;
  let seen = { w: plot.clientWidth, h: plot.clientHeight, layout: layout() };
  new ResizeObserver(() => {
    const next = { w: plot.clientWidth, h: plot.clientHeight, layout: layout() };
    // 관찰을 시작할 때 오는 첫 알림은 크기가 같으므로 넘어갑니다. 등장 움직임을 끊지 않기 위해서입니다.
    if (next.w === seen.w && next.h === seen.h) return;
    chart.resize({ animation: { duration: 0 } });
    if (next.layout !== seen.layout) chart.setOption(buildOption(plot, cfg, ctx, css, family, false), { notMerge: true });
    keepRatio();
    seen = next;
  }).observe(plot);
}

// 그리지 못하면 값을 읽을 수 있게 표와 결과 문장으로 표시합니다.
function fail(plot: HTMLElement, error: unknown): void {
  console.error('차트를 그리지 못했습니다:', plot.getAttribute('aria-label'), error);
  showFallback(plot);
}

// canvas 는 글꼴을 기다리지 않고 그리므로, 차트에 쓰는 글자의 글꼴 파일을 먼저 불러옵니다(한글 글꼴은 글자 범위별로 파일이 나뉘어 있습니다).
async function loadFonts(family: string, text: string): Promise<void> {
  try {
    await Promise.all(FONT_WEIGHTS.map((weight) => document.fonts.load(`${weight} 13px ${family}`, text)));
  } catch (error) {
    console.warn('차트의 글꼴을 불러오지 못해 기본 글꼴로 그립니다:', error);
  }
}

/** 페이지의 차트(.plot[data-chart])를 그립니다. 글꼴을 불러온 뒤, viewport 가까이에 들어온 차트부터 그립니다. */
export async function mountCharts(root: ParentNode = document): Promise<void> {
  const plots = [...root.querySelectorAll<HTMLElement>('.plot[data-chart]')];
  if (!plots.length) return;
  const family = getComputedStyle(document.body).fontFamily;
  await loadFonts(family, plots.map((p) => p.dataset.chart).join(''));
  const pending = new Set(plots);
  const observer = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach((e) => render(e.target as HTMLElement, true)), { rootMargin: `${NEAR}px` });
  function render(plot: HTMLElement, animate: boolean): void {
    if (!pending.delete(plot)) return;
    observer.unobserve(plot);
    try {
      draw(plot, family, animate);
    } catch (error) {
      fail(plot, error);
    }
  }
  plots.forEach((p) => observer.observe(p));
  // 인쇄는 스크롤 위치와 무관하게 문서 전체를 출력하므로, 아직 그리지 않은 차트를 움직임 없이 전부 그립니다.
  addEventListener('beforeprint', () => [...pending].forEach((p) => render(p, false)));
}

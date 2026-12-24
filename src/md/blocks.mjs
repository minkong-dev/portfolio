// Markdown 의 ```figure, ```video, ```seq 블록(YAML)을 HTML 로 바꿉니다. 빌드 시점에만 실행됩니다.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { esc } from './charts.mjs';
import { BASE } from '../../site.config.mjs';

// 페이지 컴포넌트에서 불러오면 이 파일이 dist 아래로 묶이므로, 파일 위치가 아니라 빌드를 실행한 폴더(저장소 최상위)를 기준으로 합니다.
const CONTENT = join(process.cwd(), 'src/content/projects') + '/';
const media = (path) => `${BASE}/media/${String(path).replace(/^\//, '')}`;
const caption = (text) => (text ? `<figcaption>${esc(text)}</figcaption>` : '');

/** src/content/projects/ 아래의 SVG 파일을 페이지에 그대로 넣습니다. 글꼴과 색 변수를 페이지에서 물려받게 하려는 것입니다. */
export function renderFigure(spec) {
  if (!spec?.src) throw new Error('figure: src 가 없습니다');
  let svg = readFileSync(CONTENT + spec.src, 'utf8').replace(/<\?xml[^>]*\?>\s*/, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  if (!/^<svg[\s>]/.test(svg)) throw new Error(`figure: ${spec.src} 가 <svg> 로 시작하지 않습니다`);
  svg = svg.replace(/^<svg/, `<svg role="img" aria-label="${esc(spec.alt ?? spec.caption ?? '')}"`);
  return `<figure class="fig${spec.wide ? ' wide' : ''}">${svg}${caption(spec.caption)}</figure>`;
}

/** public/media/ 아래의 영상을 넣습니다. 소리가 없는 화면 녹화용입니다. */
export function renderVideo(spec) {
  if (!spec?.src) throw new Error('video: src 가 없습니다');
  const poster = spec.poster ? ` poster="${media(spec.poster)}"` : '';
  return `<figure class="shot video${spec.wide === false ? '' : ' wide'}"><video controls muted loop playsinline preload="metadata"${poster}><source src="${media(spec.src)}" type="video/mp4"></video>${caption(spec.caption)}</figure>`;
}

/**
 * 순서도. lanes 는 참여자, steps 는 위에서 아래로의 사건입니다.
 *   - [from, to, 글]            화살표
 *   - { from, to, text, dash }  dash: true 면 응답·비동기 표시(점선)
 *   - { note, at, to }          설명 상자. at 부터 to 까지(생략하면 at 하나)의 lane 위에 놓습니다
 *   - { fail, at }              그 lane 에서 중단된 지점(X 표시)과 설명
 */
export function renderSeq(spec) {
  const lanes = spec.lanes;
  const LW = spec.laneWidth ?? 176, PAD = 24, TOP = 54, STEP = spec.step ?? 46;
  const W = PAD * 2 + LW * lanes.length;
  const cx = (name) => {
    const i = lanes.indexOf(name);
    if (i < 0) throw new Error(`seq: lanes 에 없는 이름입니다 (${name})`);
    return PAD + LW * i + LW / 2;
  };
  let y = TOP + 26;
  const parts = [];
  for (const raw of spec.steps) {
    const s = Array.isArray(raw) ? { from: raw[0], to: raw[1], text: raw[2] } : raw;
    if (s.note !== undefined) {
      const a = cx(s.at), b = cx(s.to ?? s.at);
      const lines = String(s.note).split('\n');
      // 글이 lane 폭보다 길면 상자를 넓힙니다. 한글 1자 12.5px, 그 밖의 글자 7px 로 어림합니다.
      const need = Math.max(...lines.map((t) => [...t].reduce((n, ch) => n + (/[\u3131-\uD79D]/.test(ch) ? 12.5 : 7), 0))) + 28;
      const mid = (a + b) / 2, half = Math.max(Math.abs(b - a) / 2 + LW / 2 - 10, need / 2);
      const x1 = Math.max(4, Math.min(mid - half, W - 4 - half * 2)), x2 = x1 + half * 2;
      const h = 14 + lines.length * 17;
      parts.push(`<rect class="q-note" x="${x1}" y="${y - 6}" width="${x2 - x1}" height="${h}" rx="4"/>` + lines.map((t, i) => `<text class="q-note-t" x="${(x1 + x2) / 2}" y="${y + 13 + i * 17}" text-anchor="middle">${esc(t)}</text>`).join(''));
      y += h + 24;
      continue;
    }
    if (s.fail !== undefined) {
      const x = cx(s.at);
      parts.push(`<path class="q-x" d="M${x - 7},${y - 7} L${x + 7},${y + 7} M${x + 7},${y - 7} L${x - 7},${y + 7}"/><text class="q-fail" x="${x + 14}" y="${y + 4}">${esc(s.fail)}</text>`);
      y += 34;
      continue;
    }
    const a = cx(s.from), b = cx(s.to);
    if (a === b) {
      parts.push(`<path class="q-arrow" d="M${a},${y - 8} h34 v20 h-28" marker-end="url(#q-head)"/><text class="q-text" x="${a + 42}" y="${y + 6}">${esc(s.text)}</text>`);
      y += STEP;
      continue;
    }
    const dir = b > a ? 1 : -1;
    parts.push(`<path class="q-arrow${s.dash ? ' dash' : ''}" d="M${a},${y} L${b - dir * 3},${y}" marker-end="url(#q-head)"/><text class="q-text" x="${(a + b) / 2}" y="${y - 8}" text-anchor="middle">${esc(s.text)}</text>`);
    y += STEP;
  }
  const H = y + 4;
  const heads = lanes.map((l, i) => {
    const x = PAD + LW * i + LW / 2;
    const lines = String(l).split('\n');
    return `<line class="q-life" x1="${x}" x2="${x}" y1="${TOP}" y2="${H - 8}"/><rect class="q-lane" x="${x - LW / 2 + 12}" y="10" width="${LW - 24}" height="36" rx="5"/>` + lines.map((t, k) => `<text class="q-lane-t" x="${x}" y="${32 - (lines.length - 1) * 7 + k * 15}" text-anchor="middle">${esc(t)}</text>`).join('');
  }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" style="max-width:${W}px" role="img" aria-label="${esc(spec.alt ?? spec.caption ?? '순서도')}"><defs><marker id="q-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z"/></marker></defs>${heads}${parts.join('')}</svg>`;
  return `<figure class="fig seq${spec.wide ? ' wide' : ''}"><div class="scroll">${svg}</div>${caption(spec.caption)}</figure>`;
}

/**
 * 구성도. 노드를 격자(col, row)에 놓고 연결선을 직각으로 긋습니다.
 *   nodes: [{ id, label, col, row, kind }]   kind: ext(외부) | hw(장비) | svc(서비스) | bus(메시지 통로) | store(저장소)
 *   edges: [[from, to], [from, to, 이름]]
 */
export function renderDiagram(spec) {
  const W = spec.nodeWidth ?? 156, H = 46, GX = spec.gapX ?? 236, GY = spec.gapY ?? 74, PAD = 18;
  const nodes = spec.nodes;
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const x = (n) => PAD + n.col * GX;
  const y = (n) => PAD + n.row * GY;
  const width = PAD * 2 + Math.max(...nodes.map((n) => n.col)) * GX + W;
  const height = PAD * 2 + Math.max(...nodes.map((n) => n.row)) * GY + H;
  const paths = (spec.edges ?? []).map(([from, to, label]) => {
    const a = byId.get(from), b = byId.get(to);
    if (!a || !b) throw new Error(`diagram: nodes 에 없는 id 입니다 (${from} 또는 ${to})`);
    if (a.col === b.col) {
      const down = b.row > a.row;
      const sx = x(a) + W / 2, sy = down ? y(a) + H : y(a), ty = down ? y(b) : y(b) + H;
      return { d: `M${sx},${sy} L${sx},${ty}`, label, lx: sx + 6, ly: (sy + ty) / 2 };
    }
    const fwd = b.col > a.col;
    const sx = fwd ? x(a) + W : x(a), sy = y(a) + H / 2;
    const tx = fwd ? x(b) : x(b) + W, ty = y(b) + H / 2;
    const mx = (sx + tx) / 2;
    const d = sy === ty ? `M${sx},${sy} L${tx},${ty}` : `M${sx},${sy} L${mx},${sy} L${mx},${ty} L${tx},${ty}`;
    return { d, label, lx: fwd ? sx + 6 : sx - 6, ly: sy - 7, anchor: fwd ? 'start' : 'end' };
  });
  const shapes = nodes.map((n) => {
    const lines = String(n.label).split('\n');
    const kind = n.kind ?? 'svc';
    const body = kind === 'store'
      ? `<path d="M0,7 Q0,0 ${W / 2},0 Q${W},0 ${W},7 L${W},${H - 4} Q${W},${H} ${W / 2},${H} Q0,${H} 0,${H - 4} Z"/><path class="lid" d="M0,7 Q${W / 2},15 ${W},7"/>`
      : `<rect width="${W}" height="${H}" rx="${kind === 'bus' ? 23 : kind === 'hw' ? 2 : 6}"/>`;
    const text = `<text x="${W / 2}" y="${H / 2 - (lines.length - 1) * 7.5 + 1}">${lines.map((t, i) => `<tspan x="${W / 2}" dy="${i === 0 ? 0 : 15}">${esc(t)}</tspan>`).join('')}</text>`;
    return `<g class="node ${kind}" transform="translate(${x(n)},${y(n)})">${body}${text}</g>`;
  }).join('');
  const svg = `<svg class="diagram" viewBox="0 0 ${width} ${height}" style="min-width:${Math.min(width, 620)}px;max-width:${width}px" role="img" aria-label="${esc(spec.alt ?? spec.caption ?? '구성도')}"><defs><marker id="d-head" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs>${paths.map((p) => `<path class="edge" d="${p.d}" marker-end="url(#d-head)"/>`).join('')}${paths.filter((p) => p.label).map((p) => `<text class="edge-label" x="${p.lx}" y="${p.ly}"${p.anchor === 'end' ? ' text-anchor="end"' : ''}>${esc(p.label)}</text>`).join('')}${shapes}</svg>`;
  return `<figure class="fig dia wide"><div class="scroll">${svg}</div>${caption(spec.caption)}</figure>`;
}

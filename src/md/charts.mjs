// Markdown 의 ```chart 블록(YAML)과 측정 결과(Delta.astro)를 차트로 바꿉니다. 빌드 시점에만 실행됩니다.
// 그림은 브라우저에서 ECharts 가 canvas 에 그립니다(src/scripts/charts.ts). 여기서는 그릴 내용(ECharts option)을 JSON 으로 만들어
// .plot 의 data-chart 에 넣고, 그림의 높이를 계산해 style 에 적습니다. 제목, legend, 표는 HTML 입니다.
// JSON 에는 함수를 넣을 수 없으므로 브라우저에서 정할 값은 placeholder 로 적습니다.
//   "var(--s1)"                색. color, borderColor, backgroundColor 의 값일 때 CSS 변수의 값으로 바꿉니다
//   { $w: 묶음, pad, min, k }   글자 폭. w[묶음] 의 글자([글자, 크기, 굵기])를 페이지의 글꼴로 잰 최대 폭으로 max(폭 + pad, min) × k 를 계산합니다
//   { $fn: 이름, ... }          함수. text 는 data 의 text, lit 은 고정 글자 v, pick 은 list 에서 순서대로 고른 글자, tip 은 값 tooltip 입니다

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isList = (v) => Array.isArray(v) && v.length > 0;
const num = (v, digits) =>
  typeof v !== 'number' ? String(v) : v.toLocaleString('ko-KR', digits === undefined ? { maximumFractionDigits: 2 } : { minimumFractionDigits: digits, maximumFractionDigits: digits });
const withUnit = (v, spec) => `${num(v, spec.digits)}${spec.unit ?? ''}`;
const percent = (share) => `${(share * 100).toFixed(1)}%`;
// 비율의 분모입니다. 값이 전부 0 이면 0 으로 나누게 되므로 1 을 반환합니다.
const denom = (v) => (v > 0 ? v : 1);

// spec 이 잘못되면 오류를 던져 빌드를 멈춥니다(plugin.mjs 가 문서 이름을 붙여 다시 던집니다).
function need(ok, message) {
  if (!ok) throw new Error(message);
}
const has = (v) => v !== undefined && v !== null && v !== '';

// 막대의 눈금은 0 에서 시작해 max 에서 끝납니다. 음수와 max 보다 큰 값은 그림 밖으로 나가므로 오류입니다. 눈금 끝(max 가 없으면 가장 큰 값)을 반환합니다.
function scaleEnd(where, values, max) {
  const top = Math.max(0, ...values);
  need(values.every((v) => v >= 0), `${where}: 값은 0 이상이어야 합니다 (${Math.min(...values)})`);
  need(max === undefined || (isNum(max) && max >= top), `${where}: max(${max}) 가 가장 큰 값(${top})보다 작습니다`);
  return max ?? top;
}

const INK = 'var(--ink)', INK2 = 'var(--ink-2)', INK3 = 'var(--ink-3)';
const HAIR = 'var(--hair)', RULE = 'var(--rule)', SURFACE = 'var(--surface)', PLANE = 'var(--plane)', MUTE = 'var(--mute)';
const BEFORE = 'var(--before)', AFTER = 'var(--after)', CLEAR = 'transparent';
// 분류 색은 정해진 순서로 6개까지입니다(--s4 ~ --s6 은 chart.css).
const SERIES = [1, 2, 3, 4, 5, 6].map((i) => `var(--s${i})`);

// 크기(px). 막대 두께 14, 같은 행의 막대 사이 2, 값 쪽 끝만 4 로 둥글게, 기준선 1.5 점선은 dataviz 표시 규격입니다.
const FS = 13, FS_SMALL = 12.5, LINE = 18;
const BAR = 14, BAR_GAP = 2, ROW_GAP = 12, GRID_GAP = 10, DELTA_GAP = 2;
const LAB_PAD = 14, VAL_PAD = 12, REF_PAD = 22, LAB_GAP = 6, NARROW_GAP = 14;
const COL_GAP = 18, COL_MIN = 100, CELL_H = 40, CELL_MIN = 56, MATRIX_HEAD = 30, SEG_H = 30, LINE_H = 300;
const BAR_SHAPE = { type: 'bar', barWidth: BAR, barGap: `${(BAR_GAP / BAR) * 100}%`, barMinHeight: 2 };
const BAR_END = { borderRadius: [0, 4, 4, 0] };
const REF_LINE = { color: INK3, width: 1.5, type: [6, 4] };
const TEXT = { $fn: 'text' };
const VALUE_LABEL = { show: true, position: 'right', distance: 8, formatter: TEXT, color: INK, fontSize: FS };
const lit = (v) => ({ $fn: 'lit', v: String(v) });

// ---------- HTML ----------
function head(spec) {
  if (!spec.title && !spec.note) return '';
  return `<figcaption class="c-head">${spec.title ? `<strong>${esc(spec.title)}</strong>` : ''}${spec.note ? `<span>${esc(spec.note)}</span>` : ''}</figcaption>`;
}

function tableView(headers, rows) {
  const th = headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('');
  const tr = rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('');
  return `<details class="c-table"><summary>표로 보기</summary><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></details>`;
}

// items 는 [이름, 색] 의 배열입니다. line 이 true 면 선 모양으로 표시합니다.
const legend = (items, line) => `<ul class="c-legend">${items.map(([name, color]) => `<li><i${line ? ' class="ln"' : ''} style="background:${color}"></i>${esc(name)}</li>`).join('')}</ul>`;

// 그림 자리. 높이는 CSS 변수(--h, 좁은 폭용 --hn)로 적고 chart.css 가 차트의 폭에 따라 고릅니다.
function plot(label, cfg, h, hn) {
  const style = `--h:${h}px${hn ? `;--hn:${hn}px` : ''}`;
  return `<div class="plot" role="img" aria-label="${esc(label)}" style="${style}" data-chart="${esc(JSON.stringify(cfg))}"></div>`;
}

const figure = (kind, spec, ...parts) => `<figure class="chart ${kind}">${head(spec)}${parts.join('')}</figure>`;
// 폭이 모자라면 그림을 줄이지 않고 가로로 스크롤합니다(grid, matrix).
const scroll = (html) => `<div class="c-scroll">${html}</div>`;

// ---------- 행 이름 ----------
// 글자 폭 추정(em). 한글과 한자는 1, 그 밖의 글자는 0.56 입니다. 줄을 나눌 위치를 정하는 데만 쓰고, 실제 폭은 브라우저에서 잽니다.
const em = (s) => [...s].reduce((w, ch) => w + (ch.codePointAt(0) > 0x2e80 ? 1 : 0.56), 0);
// 1줄의 최대 폭(em). 행 이름은 15, 폭이 좁을 때의 가로축 이름은 20 입니다(12.5px 글자로 250px).
const WRAP_EM = 15, NAME_EM = 20;

// 긴 이름을 띄어쓰기에서 나눕니다. 줄 수는 폭 추정으로 정하고, 줄마다 길이가 비슷해지는 위치에서 나눕니다.
function wrap(label, limit = WRAP_EM) {
  const words = label.split(' ');
  const count = Math.ceil(em(label) / limit);
  if (count <= 1 || words.length === 1) return [label];
  const target = em(label) / count;
  const lines = [];
  let cur = '';
  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && lines.length < count - 1 && Math.abs(em(next) - target) > Math.abs(em(cur) - target)) {
      lines.push(cur);
      cur = word;
    } else cur = next;
  }
  return [...lines, cur];
}

// ECharts 는 "{이름|글}" 을 rich text(글자의 일부에만 다른 모양을 지정하는 표기)로 읽습니다. 문서의 글자가 rich text 로 읽히지 않게 "{" 뒤에 폭이 없는 공백을 넣고,
// rich text 안에서는 "}" 가 끝 기호이므로 전각 문자로 바꿉니다.
const plain = (s) => s.replace(/\{(?=[a-zA-Z0-9_]+\|)/g, '{\u200b');
const small = (s) => `{s|${s.replaceAll('}', '\uff5d')}}`;

// 행 1개의 이름. text 는 그릴 글자(작은 글씨는 rich text 의 s), name 은 tooltip 과 표에 쓸 이름, h 는 높이, measure 는 폭을 잴 글자입니다.
function rowLabel(r) {
  const label = String(r.label ?? '');
  const sub = r.sub === undefined || r.sub === null ? '' : String(r.sub);
  const lines = wrap(label);
  return {
    name: sub ? `${label} (${sub})` : label,
    text: [...lines.map(plain), ...(sub ? [small(sub)] : [])].join('\n'),
    h: (lines.length + (sub ? 1 : 0)) * LINE,
    emph: Boolean(r.emph),
    measure: [...lines.map((l) => [l, FS, r.emph ? 600 : 400]), ...(sub ? [[sub, FS_SMALL, 400]] : [])],
  };
}

// 행 이름은 축 이름표 대신, 막대 묶음과 같은 높이의 투명한 막대에 붙인 글자로 그립니다.
// 행마다 굵기를 다르게 하고, 폭이 좁을 때 막대 위로 옮기고, 기준선을 가리는 배경을 글자 크기만큼만 두기 위해서입니다.
function rowHost(labels, groupH, yAxisIndex, color) {
  return {
    id: 'rows', type: 'bar', yAxisIndex, silent: true, animation: false, z: 6, barWidth: groupH, itemStyle: { color: CLEAR },
    label: {
      show: true, position: [{ $w: 'lab', pad: LAB_PAD, k: -1 }, '50%'], align: 'left', verticalAlign: 'middle', formatter: TEXT,
      // ECharts 6 은 작은 글씨(rich text)에도 행 이름의 굵기를 그대로 적용하므로, 강조한 행에서도 굵게 쓰지 않도록 굵기를 따로 적습니다.
      color, fontSize: FS, lineHeight: LINE, rich: { s: { color: INK3, fontSize: FS_SMALL, fontWeight: 400, lineHeight: LINE } },
    },
    data: labels.map((l) => ({ value: 0, text: l.text, ...(l.emph ? { label: { color: INK, fontWeight: 600 } } : {}) })),
  };
}

// ---------- 가로 막대 (bars, grid, 측정 결과가 함께 씁니다) ----------
// 막대 1개. 숫자가 아닌 값은 막대 없이 문구만 표시하고, 빈 문구는 아무것도 그리지 않습니다.
function cell(v, text, color) {
  if (isNum(v)) return { value: v, text, tip: text, itemStyle: { color } };
  if (v === '') return { value: null, text: '' };
  return { value: 0, text: String(v), tip: String(v), itemStyle: { color: CLEAR }, label: { color: INK3 } };
}

// 행의 축. 위에서 아래로 문서 순서이고, 축의 선이 막대의 시작선입니다. 값의 축은 그리지 않습니다(막대마다 값을 적습니다).
const rowAxis = (names) => ({ type: 'category', inverse: true, data: names, axisLine: { lineStyle: { color: RULE } }, axisTick: { show: false }, axisLabel: { show: false } });
const hiddenAxis = (names) => ({ type: 'category', inverse: true, data: names, show: false, axisPointer: { show: false } });

// 가리키는 대상은 행 전체입니다. 가리킨 행을 옅은 띠로 덮고 그 행의 값을 tooltip 1개에 모읍니다.
const rowTip = (foot = []) => ({ trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: INK, opacity: 0.05 } }, formatter: { $fn: 'tip', ...(foot.length ? { foot } : {}) } });
// tooltip 에 적는 기준선. 이름에 값이 이미 들어 있으면 값을 따로 적지 않습니다.
const refFoot = (refs) => refs.map((r) => [r.label.includes(r.text) ? '' : r.text, r.label]);

// 기준선(세로 점선)과 이름. 이름은 선의 위쪽 끝에 놓고, 선이 양 끝에 가까우면 그림 밖으로 나가지 않게 안쪽으로 정렬합니다.
function refMark(ref, max) {
  const at = ref.value / max;
  return {
    silent: true, symbol: 'none', precision: 10, lineStyle: REF_LINE,
    label: { position: 'start', distance: 5, formatter: lit(ref.label), color: INK3, fontSize: FS_SMALL, align: at > 0.8 ? 'right' : at < 0.2 ? 'left' : 'center' },
    data: [{ xAxis: ref.value }],
  };
}

// 기준선은 막대 위, 값 글자 아래에 그립니다. 기준선이 있으면 값 글자만 그리는 투명한 막대(같은 자리, 다른 축)를 기준선보다 위층에 둡니다.
function barSeries(series, ref, max) {
  const bars = series.map((s, si) => ({
    ...BAR_SHAPE, ...(s.name ? { name: s.name } : {}), yAxisIndex: 0, itemStyle: BAR_END, data: s.data,
    ...(ref ? {} : { label: VALUE_LABEL }),
    ...(ref && si === 0 ? { id: 'b0', markLine: refMark(ref, max) } : {}),
  }));
  if (!ref) return bars;
  const carriers = series.map((s) => ({
    ...BAR_SHAPE, yAxisIndex: 1, silent: true, z: 6, itemStyle: { color: CLEAR },
    label: { ...VALUE_LABEL, distance: 4, padding: [1, 4], backgroundColor: SURFACE },
    data: s.data.map(({ value, text, label }) => ({ value, text, ...(label ? { label } : {}) })),
  }));
  return [...bars, ...carriers];
}

/**
 * 가로 막대 차트 1개의 option, 폭이 좁을 때 덮어쓸 값(narrow), 폭을 잴 글자(w), 높이(h, hn).
 * labels 는 rowLabel 의 결과, series 는 [{ name, data: cell[] }], ref 는 { value, label, text } 또는 undefined 입니다.
 */
function barChart({ labels, series, max, ref, gap, labelColor }) {
  const n = labels.length;
  const names = labels.map((l) => l.name);
  const groupH = series.length * BAR + (series.length - 1) * BAR_GAP;
  const labelH = Math.max(...labels.map((l) => l.h));
  const band = Math.max(groupH, labelH) + gap;
  const top = ref?.label ? REF_PAD : 0;
  const option = {
    grid: { left: { $w: 'lab', pad: LAB_PAD }, right: { $w: 'val', pad: VAL_PAD }, top, height: n * band, outerBoundsMode: 'none' },
    xAxis: [{ type: 'value', min: 0, max, show: false }],
    yAxis: [{ ...rowAxis(names), id: 'y' }, ...(ref ? [hiddenAxis(names)] : []), hiddenAxis(names)],
    tooltip: rowTip(ref ? refFoot([ref]) : []),
    series: [...barSeries(series, ref, max), rowHost(labels, groupH, ref ? 2 : 1, labelColor)],
  };
  // 폭이 좁을 때: 행 이름을 막대 위에 놓습니다. 행 1개는 이름, 6px, 막대이고 행 사이는 14px 입니다.
  // 막대는 행의 가운데에 놓이므로, 첫 행의 이름이 그림의 위쪽 끝에서 시작하도록 grid 의 시작을 rise 만큼 내립니다.
  // 행의 띠는 막대가 가운데여서 이름과 어긋나고 시작선은 이름을 지나가므로 둘 다 그리지 않습니다.
  const step = labelH + LAB_GAP + groupH;
  const rise = (labelH - NARROW_GAP + LAB_GAP) / 2;
  const narrow = {
    grid: { left: 0, top: top + rise, height: n * (step + NARROW_GAP) },
    yAxis: [{ id: 'y', axisLine: { show: false } }],
    tooltip: { axisPointer: { type: 'none' } },
    series: [
      { id: 'rows', label: { position: [ref ? -4 : 0, -LAB_GAP], verticalAlign: 'bottom', ...(ref ? { padding: [0, 4], backgroundColor: SURFACE } : {}) } },
      // 기준선은 grid 의 시작에서 시작하므로, 이름이 첫 행의 이름과 겹치지 않게 rise 만큼 더 올립니다.
      ...(ref ? [{ id: 'b0', markLine: { label: { distance: 5 + rise } } }] : []),
    ],
  };
  const w = { lab: labels.flatMap((l) => l.measure), val: series.flatMap((s) => s.data.filter((d) => d.text).map((d) => [d.text, FS, d.label?.fontWeight ?? 400])) };
  return { option, narrow, w, h: top + n * band, hn: top + n * step + (n - 1) * NARROW_GAP + 2 };
}

/** 가로 막대. 행마다 값 1개(단일 계열) 또는 여러 개(legend 순서의 계열). */
function bars(spec) {
  need(isList(spec.rows), 'bars: rows 가 없습니다');
  const names = spec.legend ?? [];
  const count = Math.max(names.length, 1);
  const multi = count > 1;
  need(count <= SERIES.length, `bars: legend 는 ${SERIES.length}개까지입니다`);
  need(!spec.ref || isNum(spec.ref.value), 'bars: ref 의 value 는 숫자여야 합니다');
  const rows = spec.rows.map((r) => ({ ...r, values: Array.isArray(r.value) ? r.value : [r.value], texts: Array.isArray(r.text) ? r.text : [r.text] }));
  need(rows.every((r) => r.values.length === count), `bars: 행마다 value 는 legend 와 같은 ${count}개여야 합니다`);
  const hasEmph = rows.some((r) => r.emph);
  const color = (r, ri, si) => {
    if (multi) return spec.ordered ? (si === 0 ? BEFORE : AFTER) : SERIES[si];
    if (spec.ordinal) return `var(--o${Math.min(ri + 1, 4)})`;
    return hasEmph && !r.emph ? MUTE : SERIES[0];
  };
  const cellOf = (r, ri, si) => {
    const v = r.values[si];
    return isNum(v) ? cell(v, String(r.texts[si] ?? withUnit(v, spec)), color(r, ri, si)) : cell(r.texts[si] ?? v ?? '측정 없음');
  };
  const series = Array.from({ length: count }, (_, si) => ({ name: multi ? String(names[si]) : '', data: rows.map((r, ri) => cellOf(r, ri, si)) }));
  const ref = spec.ref && { value: spec.ref.value, label: String(spec.ref.label ?? ''), text: withUnit(spec.ref.value, spec) };
  const max = denom(scaleEnd('bars', [...(ref ? [ref.value] : []), ...rows.flatMap((r) => r.values).filter(isNum)], spec.max));
  const labels = rows.map(rowLabel);
  const { option, narrow, w, h, hn } = barChart({ labels, series, max, ref, gap: ROW_GAP, labelColor: INK2 });
  const trows = rows.map((r, ri) => [labels[ri].name, ...r.values.map((v) => (isNum(v) ? withUnit(v, spec) : String(v ?? '')))]);
  return figure(
    'bars', spec,
    multi ? legend(names.map((name, si) => [name, color({}, 0, si)])) : '',
    plot(spec.title ?? '가로 막대 차트', { option, narrow, w }, h, hn),
    tableView(['항목', ...(multi ? names : [spec.valueName ?? '값'])], ref ? [...trows, [ref.label, ref.text]] : trows),
  );
}

/** 지표별 막대 묶음. 행 × 지표이고 지표(열)마다 눈금이 따로입니다. 행 이름은 왼쪽에 1번만 놓습니다. */
function grid(spec) {
  const { cols } = spec;
  need(isList(cols), 'grid: cols 가 없습니다');
  need(isList(spec.rows), 'grid: rows 가 없습니다');
  need(spec.rows.every((r) => Array.isArray(r.values) && r.values.length === cols.length), `grid: 행마다 values 는 cols 와 같은 ${cols.length}개여야 합니다`);
  need(cols.every((c) => has(c.label)), 'grid: cols 마다 label 이 있어야 합니다');
  const text = (v, ci) => `${num(v, cols[ci].digits ?? spec.digits)}${cols[ci].unit ?? spec.unit ?? ''}`;
  const hasEmph = spec.rows.some((r) => r.emph);
  const labels = spec.rows.map(rowLabel);
  const names = labels.map((l) => l.name);
  const data = cols.map((_, ci) => spec.rows.map((r) => (isNum(r.values[ci]) ? cell(r.values[ci], text(r.values[ci], ci), hasEmph && !r.emph ? MUTE : SERIES[0]) : cell(r.values[ci] ?? ''))));
  const top = cols.some((c) => c.sub) ? 44 : 26;
  const h = labels.length * (Math.max(BAR, ...labels.map((l) => l.h)) + GRID_GAP);
  const option = {
    // 가로 위치(left, width)는 브라우저가 차트의 폭으로 정합니다(cols).
    grid: cols.map(() => ({ top, height: h, outerBoundsMode: 'none' })),
    xAxis: cols.map((c, ci) => ({ type: 'value', gridIndex: ci, min: 0, max: denom(scaleEnd(`grid 의 ${c.label}`, spec.rows.map((r) => r.values[ci]).filter(isNum), c.max)), show: false })),
    yAxis: [...cols.map((_, ci) => ({ ...rowAxis(names), gridIndex: ci })), hiddenAxis(names)],
    title: cols.map((c) => ({ text: String(c.label), subtext: String(c.sub ?? ''), top: 0, padding: 0, itemGap: 2, textStyle: { color: INK, fontSize: FS, fontWeight: 600 }, subtextStyle: { color: INK3, fontSize: 12 } })),
    // 어느 열을 가리켜도 같은 행의 값을 전부 tooltip 에 모읍니다.
    axisPointer: { link: [{ yAxisIndex: cols.map((_, ci) => ci) }] },
    tooltip: rowTip(),
    series: [...cols.map((c, ci) => ({ ...BAR_SHAPE, name: String(c.label), xAxisIndex: ci, yAxisIndex: ci, itemStyle: BAR_END, label: VALUE_LABEL, data: data[ci] })), rowHost(labels, BAR, cols.length, INK2)],
  };
  const cfg = {
    option,
    w: { lab: labels.flatMap((l) => l.measure), ...Object.fromEntries(data.map((d, ci) => [`v${ci}`, d.filter((c) => c.text).map((c) => [c.text, FS, 400])])) },
    // left 는 행 이름의 자리, right 는 열마다 값 글자의 자리입니다.
    cols: { left: { $w: 'lab', pad: LAB_PAD }, gap: COL_GAP, right: cols.map((_, ci) => ({ $w: `v${ci}`, pad: VAL_PAD })) },
    min: [{ $w: 'lab', pad: LAB_PAD }, cols.length * COL_MIN + (cols.length - 1) * COL_GAP],
  };
  const trows = spec.rows.map((r, ri) => [names[ri], ...r.values.map((v, ci) => (isNum(v) ? text(v, ci) : String(v ?? '')))]);
  return figure('grid', spec, scroll(plot(spec.title ?? '지표별 막대 차트', cfg, top + h)), tableView(['항목', ...cols.map((c) => c.label)], trows));
}

// ---------- 꺾은선 ----------
function ticks(lo, hi, count = 4) {
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
  const a = Math.floor(lo / step) * step;
  const b = Math.ceil(hi / step) * step;
  const out = [];
  for (let t = a; t <= b + step / 1e6; t += step) out.push(Number(t.toFixed(10)));
  return out;
}

// 세로 범위와 눈금. yMin, yMax 가 없으면 값, band, 기준선에서 구합니다.
function lineScale(spec, refs) {
  const vals = [...spec.series.flatMap((s) => [...s.values, ...(s.band ?? []).flat()]), ...refs.map((r) => r.value)].filter(isNum);
  const yLo = spec.yMin ?? Math.min(...vals), yHi = spec.yMax ?? Math.max(...vals);
  if (!(yHi > yLo)) throw new Error(`line: 세로 범위가 0 입니다(${yLo} ~ ${yHi}). yMin 과 yMax 를 지정하세요`);
  const all = ticks(yLo, yHi, spec.yTicks ?? 4);
  const lo = spec.yMin ?? all[0], hi = spec.yMax ?? all.at(-1);
  return { lo, hi, tk: all.filter((t) => t >= lo && t <= hi) };
}

// 선 끝의 이름표("이름 마지막 값"). 계열이 4개를 넘거나 이름표끼리 15px 안으로 가까우면 그리지 않고 legend 에 맡깁니다.
function lineEnds(spec, { lo, hi }, plotH) {
  const last = spec.series.map((s) => s.values.findLast(isNum));
  const ys = last.filter(isNum).map((v) => ((hi - v) / (hi - lo)) * plotH).sort((a, b) => a - b);
  const apart = ys.every((y, i) => i === 0 || y - ys[i - 1] >= 15);
  return {
    show: spec.endLabels !== false && spec.series.length <= 4 && apart,
    texts: spec.series.map((s, si) => (isNum(last[si]) ? `${s.name} ${withUnit(last[si], spec)}` : '')),
  };
}

// band 는 아래쪽 경계선과 그 위에 쌓은 폭(위 - 아래)의 면으로 그립니다. 둘 다 선은 그리지 않습니다.
const bandPart = (si, data) => ({ type: 'line', stack: `band${si}`, stackStrategy: 'all', silent: true, symbol: 'none', z: 1, lineStyle: { opacity: 0 }, tooltip: { show: false }, data });

// 선 2px, 점은 지름 8px 에 배경색 테두리 2px 입니다.
function lineSeries(spec, ends) {
  return spec.series.flatMap((s, si) => {
    const color = SERIES[si];
    const band = s.band ? [bandPart(si, s.band.map(([lo]) => lo)), { ...bandPart(si, s.band.map(([lo, hi]) => hi - lo)), areaStyle: { color, opacity: 0.12 } }] : [];
    const main = {
      id: `l${si}`, name: String(s.name), type: 'line', symbol: 'circle', symbolSize: 10, showSymbol: spec.dots !== false,
      lineStyle: { color, width: 2, cap: 'round', join: 'round' }, itemStyle: { color, borderColor: SURFACE, borderWidth: 2 },
      endLabel: { show: ends.show, distance: 8, formatter: lit(ends.texts[si]), color: INK, fontSize: FS_SMALL },
      data: s.values.map((v) => (isNum(v) ? { value: v, tip: withUnit(v, spec) } : { value: null })),
    };
    return [...band, main];
  });
}

// 가로 기준선. 꺾은선 아래층에 그리고, 이름은 오른쪽 끝 위에 둡니다. at: start 는 왼쪽 끝, below: true 는 선 아래입니다.
const refLines = (refs) => ({
  silent: true, symbol: 'none', precision: 10, z: 1, lineStyle: REF_LINE, label: { color: INK3, fontSize: FS_SMALL },
  data: refs.map((r) => ({ yAxis: r.value, label: { position: `inside${r.at === 'start' ? 'Start' : 'End'}${r.below ? 'Bottom' : 'Top'}`, formatter: lit(r.label) } })),
});

// 강조할 점 1개: 점을 두른 원과 굵은 설명. anchor 는 설명의 정렬 기준(start, middle, end)입니다.
function markPoint(spec) {
  const { mark } = spec;
  const value = spec.series[mark.series ?? 0]?.values[mark.index];
  need(isNum(value), 'line: mark 의 series, index 가 가리키는 값이 없습니다');
  return {
    silent: true, symbol: 'circle', symbolSize: 16, itemStyle: { color: CLEAR, borderColor: INK, borderWidth: 1.5 },
    label: { show: true, position: mark.below ? 'bottom' : 'top', distance: 8, align: { start: 'left', end: 'right' }[mark.anchor] ?? 'center', formatter: lit(mark.label), color: INK, fontSize: FS_SMALL, fontWeight: 600 },
    data: [{ coord: [mark.index, value] }],
  };
}

function lineOption(spec, refs, scale, ends) {
  const unit = spec.unit ?? '';
  const axisText = { color: INK3, fontSize: FS_SMALL, margin: 10 };
  const marked = `l${spec.mark?.series ?? 0}`;
  return {
    // 축 이름표의 자리는 ECharts 가 grid 를 줄여 만듭니다. 오른쪽에는 선 끝 이름표의 폭만큼 자리를 둡니다.
    grid: { left: 2, right: ends.show ? { $w: 'end', pad: 18 } : 16, top: 18, bottom: 2 },
    xAxis: {
      type: 'category', data: spec.x.map(String), boundaryGap: spec.x.length === 1, name: spec.xLabel === undefined ? undefined : String(spec.xLabel), nameLocation: 'middle', nameGap: 32, nameTextStyle: { color: INK3, fontSize: FS_SMALL },
      axisLine: { lineStyle: { color: RULE } }, axisTick: { show: false },
      // 이름표는 전부(xEvery 가 있으면 그 간격으로) 그리고, 폭이 좁아 서로 겹치는 이름표만 그리지 않습니다.
      axisLabel: { ...axisText, interval: spec.xEvery ? spec.xEvery - 1 : 0, hideOverlap: true, ...(spec.xEvery ? { showMaxLabel: true } : {}) },
    },
    yAxis: {
      type: 'value', min: scale.lo, max: scale.hi, axisLabel: { ...axisText, customValues: scale.tk, formatter: { $fn: 'pick', list: scale.tk.map((t) => `${num(t)}${unit}`) } },
      axisTick: { show: false, customValues: scale.tk }, splitLine: { lineStyle: { color: HAIR } },
    },
    // 세로 안내선이 가리키는 가로 위치의 값을 tooltip 1개에 모읍니다. 안내선은 꺾은선 아래층에 그립니다.
    tooltip: { trigger: 'axis', axisPointer: { type: 'line', z: 1, lineStyle: { color: INK3, width: 1, type: 'solid' } }, formatter: { $fn: 'tip', ...(refs.length ? { foot: refFoot(refs) } : {}) } },
    series: lineSeries(spec, ends).map((s) => ({ ...s, ...(s.id === 'l0' && refs.length ? { markLine: refLines(refs) } : {}), ...(spec.mark && s.id === marked ? { markPoint: markPoint(spec) } : {}) })),
  };
}

/** 꺾은선. x 는 숫자 또는 이름표의 배열이고 같은 간격으로 놓습니다. 가로 기준선은 ref(1개) 또는 refs(여러 개). */
function line(spec) {
  need(isList(spec.x), 'line: x 가 없습니다');
  need(isList(spec.series), 'line: series 가 없습니다');
  need(spec.series.length <= SERIES.length, `line: series 는 ${SERIES.length}개까지입니다`);
  need(spec.series.every((s) => has(s.name)), 'line: series 마다 name 이 있어야 합니다');
  need(!spec.mark || has(spec.mark.label), 'line: mark 에 label 이 있어야 합니다');
  need(spec.series.every((s) => Array.isArray(s.values) && s.values.length === spec.x.length), `line: series 의 values 는 x 와 같은 ${spec.x.length}개여야 합니다`);
  need(spec.series.every((s) => !s.band || (s.band.length === spec.x.length && s.band.every((b) => Array.isArray(b) && b.length === 2 && b.every(isNum)))), 'line: band 는 x 마다 [아래, 위] 숫자 2개여야 합니다');
  const refs = [...(spec.refs ?? []), ...(spec.ref ? [spec.ref] : [])].map((r) => ({ ...r, label: String(r.label ?? ''), text: withUnit(r.value, spec) }));
  need(refs.every((r) => isNum(r.value)), 'line: ref, refs 의 value 는 숫자여야 합니다');
  const h = spec.height ?? LINE_H;
  need(isNum(h) && h > 0, 'line: height 는 0 보다 큰 숫자여야 합니다');
  const scale = lineScale(spec, refs);
  const ends = lineEnds(spec, scale, h - 18 - (spec.xLabel ? 54 : 30));
  // 폭이 좁으면 선 끝 이름표를 그리지 않고, 긴 가로축 이름은 그림 밖으로 나가지 않게 줄을 나눕니다.
  const nameLines = spec.xLabel === undefined ? [] : wrap(String(spec.xLabel), NAME_EM);
  const narrow = {
    ...(ends.show ? { grid: { right: 16 }, series: spec.series.map((_, si) => ({ id: `l${si}`, endLabel: { show: false } })) } : {}),
    ...(nameLines.length > 1 ? { xAxis: { name: nameLines.join('\n') } } : {}),
  };
  const cfg = {
    option: lineOption(spec, refs, scale, ends),
    ...(Object.keys(narrow).length ? { narrow } : {}),
    ...(ends.show ? { w: { end: ends.texts.map((t) => [t, FS_SMALL, 400]) } } : {}),
  };
  const names = spec.series.map((s) => s.name);
  const trows = spec.x.map((x, i) => [String(x), ...spec.series.map((s) => (isNum(s.values[i]) ? withUnit(s.values[i], spec) : ''))]);
  return figure(
    'line', spec,
    names.length > 1 ? legend(names.map((name, si) => [name, SERIES[si]]), true) : '',
    plot(spec.title ?? '꺾은선 차트', cfg, h),
    tableView([spec.xLabel ?? '', ...names], [...trows, ...refs.map((r) => [r.label, r.text])]),
  );
}

// ---------- 혼동 행렬, 띠 ----------
const CORNER = '실제 ＼ 예측';

/** 혼동 행렬. 행은 실제, 열은 예측이고 칸의 색은 행 안에서의 비율(6단계)입니다. 마지막 열은 recall 입니다. */
function matrix(spec) {
  const L = spec.labels;
  need(isList(L), 'matrix: labels 가 없습니다');
  const n = L.length;
  need(Array.isArray(spec.rows) && spec.rows.length === n && spec.rows.every((r) => Array.isArray(r) && r.length === n && r.every(isNum)), `matrix: rows 는 labels 와 같은 ${n}행 ${n}열의 숫자여야 합니다`);
  const sums = spec.rows.map((row) => row.reduce((a, b) => a + b, 0));
  const recall = spec.rows.map((row, ri) => percent(row[ri] / denom(sums[ri])));
  const count = (v, ri, ci) => {
    const share = v / denom(sums[ri]);
    const step = v === 0 ? 0 : Math.min(6, Math.max(1, Math.ceil(share * 6)));
    // 진한 칸(4단계 이상)의 글자는 배경색으로 적습니다.
    return { value: [ci, ri, v, step], text: v === 0 ? '' : num(v), head: `실제 ${L[ri]}, 예측 ${L[ci]}`, tip: `${num(v)}건 (${percent(share)})`, ...(step >= 4 ? { label: { color: SURFACE } } : {}) };
  };
  const data = spec.rows.flatMap((row, ri) => [
    ...row.map((v, ci) => count(v, ri, ci)),
    { value: [n, ri, 0, -1], text: recall[ri], head: `${L[ri]} recall`, tip: `${recall[ri]} (${num(sums[ri])}건 중 ${num(row[ri])}건)`, label: { color: INK2 } },
  ]);
  const axis = { type: 'category', axisLine: { show: false }, axisTick: { show: false } };
  const axisText = { color: INK2, fontSize: FS, interval: 0 };
  const left = { $w: 'row', pad: 10 }, width = { $w: 'col', pad: 16, min: CELL_MIN, k: n + 1 };
  const option = {
    grid: { left, top: MATRIX_HEAD, width, height: n * CELL_H, outerBoundsMode: 'none' },
    xAxis: { ...axis, data: [...L.map(String), 'recall'], position: 'top', axisLabel: axisText },
    yAxis: { ...axis, data: L.map(String), inverse: true, axisLabel: { ...axisText, margin: 10 } },
    title: { text: CORNER, left: { $w: 'row', pad: 0 }, top: 8, padding: 0, textAlign: 'right', textStyle: { color: INK3, fontSize: 12, fontWeight: 400 } },
    // 칸의 색은 값의 4번째 숫자(색 단계)로 정합니다. -1 은 recall 열입니다.
    visualMap: { type: 'piecewise', show: false, dimension: 3, pieces: [{ value: -1, color: SURFACE }, { value: 0, color: PLANE }, ...[1, 2, 3, 4, 5, 6].map((i) => ({ value: i, color: `var(--heat-${i})` }))] },
    tooltip: { trigger: 'item', formatter: { $fn: 'tip' } },
    series: [{ type: 'heatmap', data, label: { show: true, formatter: TEXT, color: INK, fontSize: FS }, itemStyle: { borderColor: SURFACE, borderWidth: 2, borderRadius: 3 }, emphasis: { itemStyle: { borderColor: INK } } }],
  };
  const w = { row: [[CORNER, 12, 400], ...L.map((l) => [String(l), FS, 400])], col: [...L.map((l) => [String(l), FS, 400]), ['recall', FS, 400]] };
  const trows = spec.rows.map((row, ri) => [L[ri], ...row.map((v) => num(v)), recall[ri]]);
  return figure('matrix', spec, scroll(plot(spec.title ?? '혼동 행렬', { option, w, min: [left, width] }, MATRIX_HEAD + n * CELL_H)), tableView([CORNER, ...L, 'recall'], trows));
}

/** 전체 1개를 부분으로 나눈 띠. 부분은 6개까지이고, 비율이 minShare(기본 11%) 이상인 부분에만 값을 적습니다. */
function segments(spec) {
  const { parts } = spec;
  need(isList(parts), 'segments: parts 가 없습니다');
  need(parts.length <= SERIES.length, `segments: parts 는 ${SERIES.length}개까지입니다`);
  need(parts.every((p) => isNum(p.value) && p.value >= 0), 'segments: parts 의 value 는 0 이상의 숫자여야 합니다');
  need(parts.every((p) => has(p.label)), 'segments: parts 마다 label 이 있어야 합니다');
  const total = denom(parts.reduce((a, p) => a + p.value, 0));
  const items = parts.map((p, i) => {
    const share = p.value / total;
    return { label: String(p.label), value: p.value, text: withUnit(p.value, spec), share: percent(share), inside: share * 100 >= (spec.minShare ?? 11), color: SERIES[i] };
  });
  const option = {
    grid: { left: 0, right: 0, top: 0, height: SEG_H, outerBoundsMode: 'none' },
    xAxis: { type: 'value', min: 0, max: total, show: false },
    yAxis: { type: 'category', data: [''], show: false },
    tooltip: { trigger: 'item', formatter: { $fn: 'tip' } },
    // 부분마다 배경색 테두리 1px 를 둘러 이웃한 부분 사이를 2px 띄웁니다. 값이 0 인 부분은 그리지 않습니다.
    series: items.filter((it) => it.value > 0).map((it) => ({
      type: 'bar', name: it.label, stack: 'all', barWidth: SEG_H, itemStyle: { color: it.color, borderColor: SURFACE, borderWidth: 1, borderRadius: 4 },
      // 색 위의 글자는 배경색으로 적고, 노란색(--s4) 위에서만 글자색으로 적습니다.
      label: { show: it.inside, position: 'insideLeft', distance: 8, formatter: TEXT, color: it.color === SERIES[3] ? INK : SURFACE, fontSize: FS_SMALL, fontWeight: 600 },
      data: [{ value: it.value, text: it.text, head: it.label, tip: `${it.text} (${it.share})` }],
    })),
  };
  const label = `${spec.title ?? '구성 비율'}: ${items.map((it) => `${it.label} ${it.text} (${it.share})`).join(', ')}`;
  return figure(
    'segments', spec,
    plot(label, { option }, SEG_H),
    // 띠 안에 값을 적지 못한 부분은 legend 에 값을 적습니다.
    legend(items.map((it) => [it.inside ? it.label : `${it.label} ${it.text}`, it.color])),
    tableView(['구간', '값', '비율'], items.map((it) => [it.label, it.text, it.share])),
  );
}

const KINDS = { bars, grid, line, matrix, segments };

/** ```chart 블록의 spec(YAML 을 읽은 객체)을 figure HTML 로 바꿉니다. spec 이 잘못되면 오류를 던집니다. */
export function renderChart(spec) {
  if (!Object.hasOwn(KINDS, spec?.kind ?? '')) throw new Error(`chart: kind 가 없거나 알 수 없습니다 (${spec?.kind}). 쓸 수 있는 값: ${Object.keys(KINDS).join(', ')}`);
  return KINDS[spec.kind](spec);
}

/**
 * 측정 결과 1건(Delta.astro)을 변경 전, 변경 후의 작은 가로 막대로 바꿉니다. 그릴 숫자가 없으면 null 을 반환합니다.
 * 음수이거나 max 보다 큰 값이 있으면 label 을 적은 오류를 던집니다.
 * @param {{ label: string, before?: number, after?: number, target?: number, max?: number, beforeName: string, afterName: string, beforeText?: string, afterText: string, targetText?: string }} r
 * @returns {{ data: string, text: string, height: number } | null} data 는 .plot 의 data-chart 값(JSON), text 는 그림 대신 읽을 글자, height 는 그림 높이(px)
 */
export function deltaChart(r) {
  const max = scaleEnd(`측정 결과 "${r.label}"`, [r.before, r.after, r.target].filter(isNum), r.max);
  if (!isNum(r.after) || !(max > 0)) return null;
  const rows = [
    ...(isNum(r.before) ? [{ name: r.beforeName, cell: cell(r.before, r.beforeText ?? num(r.before), BEFORE) }] : []),
    { name: r.afterName, cell: { ...cell(r.after, r.afterText, AFTER), label: { fontWeight: 600 } } },
  ];
  const ref = isNum(r.target) ? { value: r.target, label: r.targetText ?? '', text: num(r.target) } : undefined;
  const { option, w, h } = barChart({ labels: rows.map((row) => rowLabel({ label: row.name })), series: [{ data: rows.map((row) => row.cell) }], max, ref, gap: DELTA_GAP, labelColor: INK3 });
  const text = [...rows.map((row) => `${row.name} ${row.cell.text}`), ...(r.targetText ? [r.targetText] : [])].join(', ');
  return { data: JSON.stringify({ option, w }), text, height: h };
}

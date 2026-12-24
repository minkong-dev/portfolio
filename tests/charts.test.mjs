// 차트 변환(src/md/charts.mjs)과 브라우저의 placeholder 치환(src/scripts/charts.ts) 검사. 실행: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderChart, deltaChart } from '../src/md/charts.mjs';
import { hydrate, FONT_WEIGHTS } from '../src/scripts/charts.ts';

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// figure HTML 의 data-chart 값(JSON)과 높이(px)를 읽습니다.
const cfg = (html) => JSON.parse(unesc(/data-chart="([^"]*)"/.exec(html)[1]));
const height = (html, name = 'h') => Number(new RegExp(`--${name}:(\\d+)px`).exec(html)?.[1]);
const byId = (c, id) => c.option.series.find((s) => s.id === id);
const texts = (series) => series.data.map((d) => d.text);

test('값이 전부 0 인 bars, grid, segments 는 NaN 을 출력하지 않습니다', () => {
  const bars = renderChart({ kind: 'bars', rows: [{ label: 'a', value: 0 }, { label: 'b', value: 0 }] });
  const grid = renderChart({ kind: 'grid', cols: [{ label: '오류', unit: '건' }], rows: [{ label: 'a', values: [0] }, { label: 'b', values: [0] }] });
  const segments = renderChart({ kind: 'segments', parts: [{ label: 'a', value: 0 }, { label: 'b', value: 0 }] });
  for (const html of [bars, grid, segments]) assert.ok(!html.includes('NaN'), html);
  // JSON 은 NaN 을 null 로 적으므로 눈금 최댓값이 숫자인지 따로 확인합니다.
  assert.equal(cfg(bars).option.xAxis[0].max, 1);
  assert.equal(cfg(grid).option.xAxis[0].max, 1);
  assert.equal(cfg(segments).option.xAxis.max, 1);
  assert.ok(segments.includes('<td>0.0%</td>'), segments);
});

test('line 의 세로 범위가 0 이면 yMin, yMax 를 지정하라는 오류로 빌드를 중단합니다', () => {
  assert.throws(() => renderChart({ kind: 'line', x: [1, 2, 3], series: [{ name: 'a', values: [5, 5, 5] }] }), /yMin/);
});

test('line 은 값이 서로 다르면 세로 범위와 눈금을 숫자로 계산합니다', () => {
  const html = renderChart({ kind: 'line', x: [1, 2, 3], series: [{ name: 'a', values: [5, 6, 7] }] });
  const { yAxis } = cfg(html).option;
  assert.ok(!html.includes('NaN'), html);
  assert.deepEqual([yAxis.min, yAxis.max], [5, 7]);
  assert.deepEqual(yAxis.axisLabel.customValues, [5, 5.5, 6, 6.5, 7]);
});

test('알 수 없는 kind 와 필수 항목이 없는 spec 은 오류입니다', () => {
  assert.throws(() => renderChart({ kind: 'pie' }), /kind/);
  assert.throws(() => renderChart(undefined), /kind/);
  assert.throws(() => renderChart({ kind: 'bars' }), /rows/);
  assert.throws(() => renderChart({ kind: 'bars', legend: ['전', '후'], rows: [{ label: 'a', value: 1 }] }), /legend/);
  assert.throws(() => renderChart({ kind: 'grid', rows: [{ label: 'a', values: [1] }] }), /cols/);
  assert.throws(() => renderChart({ kind: 'grid', cols: [{ label: 'c' }], rows: [{ label: 'a', values: [1, 2] }] }), /values/);
  assert.throws(() => renderChart({ kind: 'line', x: [1, 2] }), /series/);
  assert.throws(() => renderChart({ kind: 'line', x: [1, 2], series: [{ name: 'a', values: [1] }] }), /values/);
  assert.throws(() => renderChart({ kind: 'matrix', labels: ['a', 'b'], rows: [[1, 2]] }), /rows/);
  assert.throws(() => renderChart({ kind: 'segments' }), /parts/);
});

test('막대의 값이 음수이거나 max 보다 크면 오류입니다', () => {
  assert.throws(() => renderChart({ kind: 'bars', max: 30, rows: [{ label: 'a', value: 32.9 }] }), /max/);
  assert.throws(() => renderChart({ kind: 'bars', max: 30, ref: { value: 40, label: '한계' }, rows: [{ label: 'a', value: 10 }] }), /max/);
  assert.throws(() => renderChart({ kind: 'bars', rows: [{ label: 'a', value: -3 }] }), /0 이상/);
  assert.throws(() => renderChart({ kind: 'grid', cols: [{ label: 'c', max: 10 }], rows: [{ label: 'a', values: [11] }] }), /max/);
  assert.throws(() => renderChart({ kind: 'grid', cols: [{ label: 'c' }], rows: [{ label: 'a', values: [-1] }] }), /0 이상/);
  const result = { label: '지연', after: 1.1, afterText: '1.1초', beforeName: '변경 전', afterName: '변경 후' };
  assert.throws(() => deltaChart({ ...result, before: 9.3, max: 5 }), /지연.*max/);
  assert.throws(() => deltaChart({ ...result, before: -1 }), /지연.*0 이상/);
  // max 가 가장 큰 값과 같으면 통과합니다.
  assert.equal(cfg(renderChart({ kind: 'bars', max: 32.9, rows: [{ label: 'a', value: 32.9 }] })).option.xAxis[0].max, 32.9);
});

test('그림에 적을 이름이 없는 spec 은 오류입니다', () => {
  assert.throws(() => renderChart({ kind: 'grid', cols: [{ unit: '건' }], rows: [{ label: 'a', values: [1] }] }), /label/);
  assert.throws(() => renderChart({ kind: 'line', x: [1, 2], series: [{ values: [1, 2] }] }), /name/);
  assert.throws(() => renderChart({ kind: 'line', x: [1, 2], mark: { index: 1 }, series: [{ name: 's', values: [1, 2] }] }), /label/);
  assert.throws(() => renderChart({ kind: 'segments', parts: [{ value: 3 }, { label: 'b', value: 1 }] }), /label/);
});

test('bars 의 text 가 문자열이면 문자열 전체를 막대 끝에 표시합니다', () => {
  const c = cfg(renderChart({ kind: 'bars', rows: [{ label: 'a', value: 9.3, text: '9.3초 (p95 18.1초)' }] }));
  assert.deepEqual(texts(c.option.series[0]), ['9.3초 (p95 18.1초)']);
  assert.equal(c.option.series[0].label.position, 'right');
});

test('bars 의 text 가 배열이면 값의 순서대로 표시합니다', () => {
  const c = cfg(renderChart({ kind: 'bars', legend: ['전', '후'], rows: [{ label: 'a', value: [9.3, 1.1], text: ['9.3초', '1.1초'] }] }));
  assert.deepEqual(c.option.series.filter((s) => s.name).map((s) => texts(s)[0]), ['9.3초', '1.1초']);
});

test('문서의 글자를 HTML 로 해석하지 않습니다', () => {
  const evil = '"><script>alert(1)</script>';
  const html = renderChart({ kind: 'grid', title: evil, cols: [{ label: '지연', unit: '<1ms' }], rows: [{ label: evil, values: [1] }] });
  assert.ok(!html.includes('<script>') && !html.includes('<1ms'), html);
  assert.ok(html.includes('<td>1&lt;1ms</td>'), html);
  // 속성이 중간에 끊기지 않아야 JSON 으로 다시 읽을 수 있습니다.
  const c = cfg(html);
  assert.equal(c.option.series[0].data[0].text, '1<1ms');
  assert.equal(c.option.yAxis[0].data[0], evil);
});

test('차트마다 접근성용 이름과 표로 보기가 있습니다', () => {
  const specs = [
    { kind: 'bars', title: '막대', rows: [{ label: 'a', value: 1 }] },
    { kind: 'grid', title: '격자', cols: [{ label: 'c' }], rows: [{ label: 'a', values: [1] }] },
    { kind: 'line', title: '선', x: [1, 2], series: [{ name: 'a', values: [1, 2] }] },
    { kind: 'matrix', title: '행렬', labels: ['a', 'b'], rows: [[9, 1], [2, 8]] },
    { kind: 'segments', title: '띠', unit: '건', parts: [{ label: 'a', value: 3 }, { label: 'b', value: 1 }] },
  ];
  for (const spec of specs) {
    const html = renderChart(spec);
    assert.match(html, new RegExp(`^<figure class="chart ${spec.kind}">`));
    assert.match(html, new RegExp(`<figcaption class="c-head"><strong>${spec.title}</strong></figcaption>`));
    assert.match(html, new RegExp(`<div class="plot" role="img" aria-label="${spec.title}[^"]*" style="--h:\\d+px`));
    assert.match(html, /<details class="c-table"><summary>표로 보기<\/summary><table>/);
  }
  assert.match(renderChart(specs[4]), /aria-label="띠: a 3건 \(75\.0%\), b 1건 \(25\.0%\)"/);
  assert.match(renderChart(specs[3]), /<th scope="row">a<\/th><td>9<\/td><td>1<\/td><td>90\.0%<\/td>/);
});

test('bars 는 행을 문서 순서대로 위에서 아래로 놓고 행 이름과 작은 글씨를 함께 표시합니다', () => {
  const html = renderChart({ kind: 'bars', unit: '개', rows: [{ label: '받은 녹음', sub: '249시간', value: 45231 }, { label: 'VAD 통과', value: 20634, emph: true }] });
  const { option, w } = cfg(html);
  assert.deepEqual([option.yAxis[0].type, option.yAxis[0].inverse, option.yAxis[0].data], ['category', true, ['받은 녹음 (249시간)', 'VAD 통과']]);
  assert.deepEqual(texts(byId({ option }, 'rows')), ['받은 녹음\n{s|249시간}', 'VAD 통과']);
  assert.equal(byId({ option }, 'rows').data[1].label.fontWeight, 600);
  assert.equal(byId({ option }, 'rows').label.rich.s.fontWeight, 400, '강조한 행에서도 작은 글씨는 굵게 쓰지 않습니다');
  assert.deepEqual(texts(option.series[0]), ['45,231개', '20,634개']);
  assert.deepEqual(w.lab, [['받은 녹음', 13, 400], ['249시간', 12.5, 400], ['VAD 통과', 13, 600]]);
  assert.deepEqual(w.val, [['45,231개', 13, 400], ['20,634개', 13, 400]]);
  assert.ok(!html.includes('c-legend'), '계열이 1개면 legend 를 넣지 않습니다');
});

test('bars 의 색은 강조, 순서, 계열에 따라 정합니다', () => {
  const colors = (spec) => cfg(renderChart(spec)).option.series.filter((s) => s.type === 'bar' && !s.silent).map((s) => s.data.map((d) => d.itemStyle.color));
  assert.deepEqual(colors({ kind: 'bars', rows: [{ label: 'a', value: 1, emph: true }, { label: 'b', value: 2 }] }), [['var(--s1)', 'var(--mute)']]);
  assert.deepEqual(colors({ kind: 'bars', ordinal: true, rows: [1, 2, 3, 4, 5].map((v) => ({ label: `r${v}`, value: v })) }), [['var(--o1)', 'var(--o2)', 'var(--o3)', 'var(--o4)', 'var(--o4)']]);
  assert.deepEqual(colors({ kind: 'bars', ordered: true, legend: ['전', '후'], rows: [{ label: 'a', value: [2, 1] }] }), [['var(--before)'], ['var(--after)']]);
  assert.deepEqual(colors({ kind: 'bars', legend: ['x', 'y', 'z'], rows: [{ label: 'a', value: [1, 2, 3] }] }), [['var(--s1)'], ['var(--s2)'], ['var(--s3)']]);
});

test('bars 의 계열이 2개 이상이면 legend 를 넣고, max 로 눈금 끝을 정합니다', () => {
  const html = renderChart({ kind: 'bars', max: 100, ordered: true, legend: ['수정 전', '수정 후'], rows: [{ label: 'a', value: [21.4, 15.9] }] });
  assert.match(html, /<ul class="c-legend"><li><i style="background:var\(--before\)"><\/i>수정 전<\/li><li><i style="background:var\(--after\)"><\/i>수정 후<\/li><\/ul>/);
  assert.deepEqual([cfg(html).option.xAxis[0].min, cfg(html).option.xAxis[0].max], [0, 100]);
});

test('bars 의 숫자가 아닌 값은 막대 없이 문구만 표시합니다', () => {
  const { option } = cfg(renderChart({ kind: 'bars', unit: '초', rows: [{ label: 'a', value: 3 }, { label: 'b', value: null }, { label: 'c', value: '해당 없음' }] }));
  assert.deepEqual(texts(option.series[0]), ['3초', '측정 없음', '해당 없음']);
  assert.deepEqual(option.series[0].data.map((d) => d.value), [3, 0, 0]);
  assert.equal(option.series[0].data[1].itemStyle.color, 'transparent');
  assert.equal(option.xAxis[0].max, 3);
});

test('bars 의 ref 는 막대 위, 값 글자 아래에 기준선과 이름을 그립니다', () => {
  const html = renderChart({ kind: 'bars', unit: 'GB', digits: 1, max: 36, ref: { value: 31.8, label: 'GPU 메모리 31.8GB' }, rows: [{ label: '배치 4', value: 5 }, { label: '배치 8', value: 32.9 }] });
  const { option } = cfg(html);
  const [bar, carrier] = option.series;
  assert.deepEqual(bar.markLine.data.map((d) => d.xAxis), [31.8]);
  assert.deepEqual(bar.markLine.label.formatter, { $fn: 'lit', v: 'GPU 메모리 31.8GB' });
  assert.equal(bar.label, undefined, '기준선이 있으면 값 글자는 위층 계열이 그립니다');
  assert.deepEqual(texts(carrier), ['5.0GB', '32.9GB']);
  assert.ok(carrier.z > (bar.markLine.z ?? 5) && carrier.silent && carrier.itemStyle.color === 'transparent');
  // 이름에 값이 이미 들어 있으면 tooltip 에 값을 따로 적지 않습니다.
  assert.deepEqual(option.tooltip.formatter.foot, [['', 'GPU 메모리 31.8GB']]);
  assert.match(html, /<th scope="row">GPU 메모리 31\.8GB<\/th><td>31\.8GB<\/td>/);
  const named = cfg(renderChart({ kind: 'bars', unit: '초', ref: { value: 2, label: '목표' }, rows: [{ label: 'a', value: 9 }] }));
  assert.deepEqual(named.option.tooltip.formatter.foot, [['2초', '목표']]);
});

test('bars 의 높이는 행 수, 계열 수, 행 이름의 줄 수로 계산합니다', () => {
  const one = renderChart({ kind: 'bars', rows: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }, { label: 'c', value: 3 }] });
  const sub = renderChart({ kind: 'bars', rows: [{ label: 'a', sub: '설명', value: 1 }, { label: 'b', value: 2 }, { label: 'c', value: 3 }] });
  const two = renderChart({ kind: 'bars', legend: ['x', 'y'], ref: { value: 1, label: '기준' }, rows: [{ label: 'a', value: [1, 2] }, { label: 'b', value: [2, 3] }] });
  assert.equal(height(one), 3 * (18 + 12));
  assert.equal(height(sub), 3 * (18 + 18 + 12));
  assert.equal(height(two), 22 + 2 * (14 + 2 + 14 + 12));
  // 폭이 좁으면 행 이름을 막대 위에 놓으므로 높이를 따로 계산합니다.
  assert.equal(height(one, 'hn'), 3 * (18 + 6 + 14) + 2 * 14 + 2);
  assert.equal(height(two, 'hn'), 22 + 2 * (18 + 6 + 30) + 14 + 2);
  assert.deepEqual(byId(cfg(one), 'rows').label.position, [{ $w: 'lab', pad: 14, k: -1 }, '50%']);
  assert.deepEqual(cfg(one).narrow.series, [{ id: 'rows', label: { position: [0, -6], verticalAlign: 'bottom' } }]);
  assert.deepEqual([cfg(one).option.grid.top, cfg(one).option.grid.height, cfg(one).narrow.grid.top, cfg(one).narrow.grid.height], [0, 90, 5, 3 * 52]);
});

test('bars 는 폭이 좁을 때 시작선과 가리킨 행의 띠를 그리지 않고, 기준선 이름을 행 이름보다 위에 놓습니다', () => {
  const plain = cfg(renderChart({ kind: 'bars', rows: [{ label: 'a', value: 1 }] }));
  assert.equal(plain.option.yAxis[0].id, 'y');
  assert.deepEqual(plain.narrow.yAxis, [{ id: 'y', axisLine: { show: false } }]);
  assert.deepEqual(plain.narrow.tooltip, { axisPointer: { type: 'none' } });
  const ref = cfg(renderChart({ kind: 'bars', ref: { value: 1, label: '기준' }, rows: [{ label: 'a', sub: '설명', value: 2 }] }));
  assert.equal(ref.option.series[0].id, 'b0');
  // 행 이름은 2줄(36px)이고 막대와 6px 떨어져 있습니다. 기준선은 행의 가운데 높이에서 시작하므로 이름을 그만큼 더 올립니다.
  assert.deepEqual(ref.narrow.series.find((s) => s.id === 'b0'), { id: 'b0', markLine: { label: { distance: 5 + (36 - 14 + 6) / 2 } } });
  // 지표별 막대 묶음은 열마다 축이 있으므로 축에 같은 id 를 붙이지 않습니다.
  const many = cfg(renderChart({ kind: 'grid', cols: [{ label: 'x' }, { label: 'y' }], rows: [{ label: 'a', values: [1, 2] }] }));
  assert.deepEqual(many.option.yAxis.map((a) => a.id), [undefined, undefined, undefined]);
});

test('행 이름이 길면 띄어쓰기에서 줄을 나누고, 중괄호를 rich text 기호로 읽지 않게 바꿉니다', () => {
  const { option } = cfg(renderChart({ kind: 'bars', rows: [{ label: '청취 불가 구간 마스킹 336개 추가한 학습 조건', sub: '{b|굵게}', value: 1 }, { label: '{s|a}', value: 2 }] }));
  const [long, brace] = texts(byId({ option }, 'rows'));
  assert.equal(long, '청취 불가 구간 마스킹\n336개 추가한 학습 조건\n{s|{b|굵게\uff5d}');
  assert.equal(brace, '{\u200bs|a}');
});

test('grid 는 지표마다 눈금이 다른 막대 묶음을 나란히 놓고 행 이름은 1번만 표시합니다', () => {
  const html = renderChart({
    kind: 'grid', unit: '%',
    cols: [{ label: '영어 WER', digits: 1 }, { label: '무음 오인식', sub: '50구간 중', unit: '건', max: 50 }],
    rows: [{ label: '출하 모델', sub: '현장 교신', values: [15.9, 3], emph: true }, { label: '공개 모델', values: [55.8, null] }],
  });
  const c = cfg(html);
  const bars = c.option.series.filter((s) => s.name);
  assert.equal(c.option.grid.length, 2);
  assert.deepEqual(c.option.xAxis.map((a) => [a.gridIndex, a.max]), [[0, 55.8], [1, 50]]);
  assert.deepEqual(bars.map((s) => [s.name, s.xAxisIndex, s.yAxisIndex]), [['영어 WER', 0, 0], ['무음 오인식', 1, 1]]);
  assert.deepEqual(bars.map(texts), [['15.9%', '55.8%'], ['3건', '']]);
  assert.equal(bars[1].data[1].value, null, '값이 없는 칸은 막대와 글자를 그리지 않습니다');
  assert.deepEqual(bars[0].data.map((d) => d.itemStyle.color), ['var(--s1)', 'var(--mute)']);
  assert.equal(c.option.series.filter((s) => s.id === 'rows').length, 1);
  assert.deepEqual(c.option.title.map((t) => [t.text, t.subtext]), [['영어 WER', ''], ['무음 오인식', '50구간 중']]);
  assert.deepEqual(c.option.axisPointer.link, [{ yAxisIndex: [0, 1] }]);
  assert.equal(height(html), 44 + 2 * (18 + 18 + 10));
  // 가로 위치는 브라우저가 차트의 폭과 글자 폭으로 정합니다. 폭이 좁으면 최소 폭을 지키고 가로로 스크롤합니다.
  assert.deepEqual(c.cols, { left: { $w: 'lab', pad: 14 }, gap: 18, right: [{ $w: 'v0', pad: 12 }, { $w: 'v1', pad: 12 }] });
  assert.deepEqual([c.w.v0, c.w.v1], [[['15.9%', 13, 400], ['55.8%', 13, 400]], [['3건', 13, 400]]]);
  assert.deepEqual(c.min, [{ $w: 'lab', pad: 14 }, 2 * 100 + 18]);
  assert.match(html, /<div class="c-scroll"><div class="plot" /);
});

test('line 은 세로 범위, 눈금, 가로 이름, 높이를 spec 대로 정합니다', () => {
  const html = renderChart({ kind: 'line', unit: '%', digits: 1, height: 260, x: [0, 1, 2, 3], xLabel: '에폭', xEvery: 2, yMin: 0, yMax: 60, yTicks: 3, series: [{ name: 'WER', values: [55.2, 18.5, 16.4, 16.6] }] });
  const { option } = cfg(html);
  assert.equal(height(html), 260);
  assert.deepEqual([option.yAxis.min, option.yAxis.max, option.yAxis.axisLabel.customValues], [0, 60, [0, 20, 40, 60]]);
  assert.deepEqual(option.yAxis.axisLabel.formatter, { $fn: 'pick', list: ['0%', '20%', '40%', '60%'] });
  assert.deepEqual([option.xAxis.type, option.xAxis.data, option.xAxis.name, option.xAxis.axisLabel.interval], ['category', ['0', '1', '2', '3'], '에폭', 1]);
  assert.deepEqual(option.series[0].data.map((d) => [d.value, d.tip]), [[55.2, '55.2%'], [18.5, '18.5%'], [16.4, '16.4%'], [16.6, '16.6%']]);
  assert.equal(option.tooltip.trigger, 'axis');
  assert.ok(!html.includes('c-legend'));
});

test('line 의 끝 이름표는 계열이 4개 이하이고 서로 떨어져 있을 때만 그립니다', () => {
  const end = (spec) => cfg(renderChart({ kind: 'line', x: [1, 2], yMin: 0, yMax: 100, ...spec })).option.series.filter((s) => s.id).map((s) => s.endLabel.show);
  assert.deepEqual(end({ series: [{ name: 'a', values: [10, 90] }, { name: 'b', values: [10, 20] }] }), [true, true]);
  assert.deepEqual(end({ series: [{ name: 'a', values: [10, 90] }, { name: 'b', values: [10, 88] }] }), [false, false]);
  assert.deepEqual(end({ endLabels: false, series: [{ name: 'a', values: [10, 90] }] }), [false]);
  const one = cfg(renderChart({ kind: 'line', unit: '%', digits: 1, x: [1, 2, 3], series: [{ name: 'WER', values: [55.2, 16.4, null] }] }));
  assert.deepEqual(one.option.series[0].endLabel.formatter, { $fn: 'lit', v: 'WER 16.4%' });
  assert.deepEqual(one.w.end, [['WER 16.4%', 12.5, 400]]);
  assert.deepEqual(one.narrow.series, [{ id: 'l0', endLabel: { show: false } }]);
});

test('line 은 폭이 좁을 때 긴 가로축 이름의 줄을 나누고, 가로 이름표는 서로 겹치는 것만 그리지 않습니다', () => {
  const make = (xLabel) => cfg(renderChart({ kind: 'line', x: [1, 2], endLabels: false, xLabel, series: [{ name: 'a', values: [10, 90] }] }));
  const long = make('1초 동안 가로세로 비가 1.35배 이상 바뀐 정답 박스의 비율');
  assert.equal(long.option.xAxis.name, '1초 동안 가로세로 비가 1.35배 이상 바뀐 정답 박스의 비율');
  assert.deepEqual(long.narrow, { xAxis: { name: '1초 동안 가로세로 비가 1.35배\n이상 바뀐 정답 박스의 비율' } });
  assert.equal(long.option.xAxis.axisLabel.hideOverlap, true);
  assert.equal(make('에폭').narrow, undefined);
  assert.equal(make(undefined).narrow, undefined);
  // YAML 이 숫자로 읽은 이름도 글자로 넘깁니다.
  assert.equal(make(2024).option.xAxis.name, '2024');
});

test('line 의 band, ref, refs, mark, dots 를 option 으로 옮깁니다', () => {
  const html = renderChart({
    kind: 'line', x: ['a', 'b', 'c'], yMin: 0, yMax: 10, dots: false,
    series: [{ name: 's', values: [1, 5, 9], band: [[0, 2], [4, 7], [8, 10]] }, { name: 't', values: [2, 3, 4] }],
    ref: { value: 6, label: '기준 6' }, refs: [{ value: 3, label: '아래 3', at: 'start', below: true }],
    mark: { series: 1, index: 2, label: '채택', below: true, anchor: 'end' },
  });
  const { option } = cfg(html);
  const [lo, hi, s, t] = option.series;
  assert.deepEqual([lo.stack, lo.data, hi.stack, hi.data, hi.areaStyle.color], ['band0', [0, 4, 8], 'band0', [2, 3, 2], 'var(--s1)']);
  assert.deepEqual([s.id, s.showSymbol, s.lineStyle.color, t.lineStyle.color], ['l0', false, 'var(--s1)', 'var(--s2)']);
  assert.deepEqual(s.markLine.data.map((d) => [d.yAxis, d.label.position, d.label.formatter.v]), [[3, 'insideStartBottom', '아래 3'], [6, 'insideEndTop', '기준 6']]);
  assert.ok(s.markLine.z < 2, '기준선은 꺾은선 아래에 그립니다');
  assert.deepEqual(t.markPoint.data, [{ coord: [2, 4] }]);
  assert.deepEqual([t.markPoint.label.position, t.markPoint.label.align, t.markPoint.label.formatter.v], ['bottom', 'right', '채택']);
  assert.deepEqual(option.tooltip.formatter.foot, [['', '아래 3'], ['', '기준 6']]);
  assert.match(html, /<ul class="c-legend"><li><i class="ln" style="background:var\(--s1\)"><\/i>s<\/li><li><i class="ln" style="background:var\(--s2\)"><\/i>t<\/li><\/ul>/);
  assert.match(html, /<th scope="row">기준 6<\/th><td>6<\/td>/);
});

test('matrix 는 행 안에서의 비율로 색 단계를 정하고 칸에 건수를, 마지막 열에 recall 을 적습니다', () => {
  const html = renderChart({ kind: 'matrix', labels: ['a', 'b', 'c'], rows: [[60, 0, 40], [1, 98, 1], [0, 0, 0]] });
  const { option, min } = cfg(html);
  const cell = (ri, ci) => option.series[0].data[ri * 4 + ci];
  // 값은 [열, 행, 건수, 색 단계] 입니다. recall 열의 색 단계는 -1(배경색)입니다.
  assert.deepEqual(option.series[0].data.slice(0, 8).map((d) => d.value), [[0, 0, 60, 4], [1, 0, 0, 0], [2, 0, 40, 3], [3, 0, 0, -1], [0, 1, 1, 1], [1, 1, 98, 6], [2, 1, 1, 1], [3, 1, 0, -1]]);
  assert.deepEqual([0, 1, 2].map((ri) => cell(ri, 3).text), ['60.0%', '98.0%', '0.0%']);
  assert.deepEqual([cell(0, 0).text, cell(0, 1).text, cell(1, 1).text, cell(2, 2).text], ['60', '', '98', '']);
  assert.deepEqual([cell(0, 2).head, cell(0, 2).tip], ['실제 a, 예측 c', '40건 (40.0%)']);
  assert.deepEqual([cell(0, 2).label, cell(1, 1).label.color], [undefined, 'var(--surface)']);
  assert.deepEqual(option.visualMap.pieces.map((p) => [p.value, p.color]), [[-1, 'var(--surface)'], [0, 'var(--plane)'], [1, 'var(--heat-1)'], [2, 'var(--heat-2)'], [3, 'var(--heat-3)'], [4, 'var(--heat-4)'], [5, 'var(--heat-5)'], [6, 'var(--heat-6)']]);
  assert.deepEqual([option.xAxis.data, option.xAxis.position, option.yAxis.data, option.yAxis.inverse], [['a', 'b', 'c', 'recall'], 'top', ['a', 'b', 'c'], true]);
  assert.deepEqual(min, [{ $w: 'row', pad: 10 }, { $w: 'col', pad: 16, min: 56, k: 4 }]);
  assert.equal(height(html), 30 + 3 * 40);
});

test('segments 는 띠 1개를 부분으로 나누고, 비율이 minShare 이상인 부분에만 값을 적습니다', () => {
  const html = renderChart({ kind: 'segments', unit: '장', parts: [{ label: '사용', value: 100 }, { label: '제외', value: 596 }, { label: '중복', value: 32 }, { label: '없음', value: 0 }] });
  const { option } = cfg(html);
  assert.deepEqual(option.series.map((s) => [s.name, s.stack, s.data[0].value, s.label.show, s.itemStyle.color]), [
    ['사용', 'all', 100, true, 'var(--s1)'], ['제외', 'all', 596, true, 'var(--s2)'], ['중복', 'all', 32, false, 'var(--s3)'],
  ]);
  assert.deepEqual([option.xAxis.max, option.series[0].data[0].text, option.series[2].data[0].tip], [728, '100장', '32장 (4.4%)']);
  assert.match(html, /<li><i style="background:var\(--s3\)"><\/i>중복 32장<\/li><li><i style="background:var\(--s4\)"><\/i>없음 0장<\/li>/);
  assert.equal(cfg(renderChart({ kind: 'segments', minShare: 20, parts: [{ label: 'a', value: 15 }, { label: 'b', value: 85 }] })).option.series[0].label.show, false);
  assert.equal(height(html), 30);
});

test('deltaChart 는 변경 전후와 목표를 작은 가로 막대로 바꾸고, 숫자가 없으면 null 을 반환합니다', () => {
  assert.equal(deltaChart({ label: '배정', beforeName: '변경 전', afterName: '변경 후', afterText: '불참 0명' }), null);
  assert.equal(deltaChart({ label: '0', beforeName: '변경 전', afterName: '변경 후', after: 0, afterText: '0건' }), null);
  const d = deltaChart({ label: '지연', before: 9.3, beforeText: '9.3초', after: 1.14, afterText: '1.14초', target: 2, targetText: '목표 2초', beforeName: '변경 전', afterName: '변경 후' });
  const c = JSON.parse(d.data);
  assert.equal(d.text, '변경 전 9.3초, 변경 후 1.14초, 목표 2초');
  assert.equal(d.height, 22 + 2 * 20);
  assert.deepEqual(c.option.series[0].data.map((v) => [v.value, v.itemStyle.color]), [[9.3, 'var(--before)'], [1.14, 'var(--after)']]);
  assert.deepEqual(texts(c.option.series[1]), ['9.3초', '1.14초']);
  assert.deepEqual(c.w.val, [['9.3초', 13, 400], ['1.14초', 13, 600]]);
  assert.deepEqual(texts(byId(c, 'rows')), ['변경 전', '변경 후']);
  assert.deepEqual([c.option.xAxis[0].max, c.option.series[0].markLine.data[0].xAxis], [9.3, 2]);
  assert.equal(c.narrow, undefined);
  const only = deltaChart({ label: '정확도', after: 85.9, afterText: '85.9%', max: 100, beforeName: '변경 전', afterName: '정확도' });
  assert.equal(only.height, 20);
  assert.equal(only.text, '정확도 85.9%');
  assert.deepEqual(JSON.parse(only.data).option.series[0].data.map((v) => v.value), [85.9]);
});

test('그림에 쓰는 글자 굵기는 브라우저가 글꼴을 미리 불러오는 굵기뿐입니다', () => {
  const weights = new Set();
  const collect = (node) => {
    if (Array.isArray(node)) return node.forEach(collect);
    if (!node || typeof node !== 'object') return;
    if ('fontWeight' in node) weights.add(node.fontWeight);
    Object.values(node).forEach(collect);
  };
  const charts = [
    { kind: 'bars', legend: ['x', 'y'], ref: { value: 1, label: '기준' }, rows: [{ label: 'a', sub: '설명', value: [1, 2], emph: true }] },
    { kind: 'grid', cols: [{ label: 'x', sub: '설명' }], rows: [{ label: 'a', values: [1], emph: true }] },
    { kind: 'line', x: [1, 2], mark: { index: 1, label: '채택' }, ref: { value: 1, label: '기준' }, series: [{ name: 's', values: [1, 2] }] },
    { kind: 'matrix', labels: ['a', 'b'], rows: [[9, 1], [2, 8]] },
    { kind: 'segments', parts: [{ label: 'a', value: 3 }, { label: 'b', value: 1 }] },
  ];
  charts.forEach((spec) => collect(cfg(renderChart(spec))));
  collect(JSON.parse(deltaChart({ label: '지연', before: 9, beforeText: '9초', after: 1, afterText: '1초', target: 2, targetText: '목표 2초', beforeName: '변경 전', afterName: '변경 후' }).data));
  // w 의 [글자, 크기, 굵기] 도 같은 굵기여야 폭을 잰 글꼴과 그린 글꼴이 같습니다.
  charts.forEach((spec) => Object.values(cfg(renderChart(spec)).w ?? {}).flat().forEach(([, , weight]) => weights.add(weight)));
  assert.deepEqual([...weights].filter((w) => !FONT_WEIGHTS.includes(w)), []);
  assert.ok(weights.has(600) && weights.has(400));
});

test('hydrate 는 색, 글자 폭, 함수 placeholder 를 실제 값으로 바꾼 새 객체를 반환합니다', () => {
  const source = {
    color: 'var(--s1)', borderColor: ['var(--ink)', 3], text: 'var(--s1)',
    left: { $w: 'lab', pad: 14 }, shift: { $w: 'lab', pad: 14, k: -1 }, wide: { $w: 'lab', pad: 4, min: 56, k: 3 },
    formatter: { $fn: 'lit', v: 'var(--s1)' },
  };
  const frozen = JSON.stringify(source);
  const out = hydrate(source, { color: (name) => ({ '--s1': '#257de0', '--ink': '#14171a' })[name], width: (name) => ({ lab: 40 })[name], fn: (spec) => () => spec.v });
  // 색은 색을 받는 키에서만 바꿉니다. 문서에서 온 글자(text, 함수 placeholder 의 내용)는 그대로 둡니다.
  assert.deepEqual({ ...out, formatter: out.formatter() }, { color: '#257de0', borderColor: ['#14171a', 3], text: 'var(--s1)', left: 54, shift: -54, wide: 168, formatter: 'var(--s1)' });
  assert.equal(JSON.stringify(source), frozen);
});

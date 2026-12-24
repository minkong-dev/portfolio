// 차트를 그리지 못했을 때의 대체 표시를 확인합니다. 실행: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { showFallback } from '../src/scripts/plot-fallback.ts';

// DOM 없이 확인하기 위한 그림 자리입니다. showFallback 이 쓰는 속성과 method 만 있습니다.
function fakePlot({ label, table }) {
  const attrs = new Map([['role', 'img'], ['aria-label', label]]);
  const style = new Map();
  const figure = { querySelector: (selector) => (selector === 'details.c-table' ? table : null) };
  return {
    hidden: false,
    textContent: '',
    style: { setProperty: (name, value) => style.set(name, value), get: (name) => style.get(name) },
    getAttribute: (name) => attrs.get(name) ?? null,
    removeAttribute: (name) => attrs.delete(name),
    hasAttribute: (name) => attrs.has(name),
    closest: (selector) => (selector === 'figure' && table ? figure : null),
  };
}

test('표가 있는 차트는 표를 펼치고 빈 그림 자리를 숨깁니다', () => {
  const table = { open: false };
  const plot = fakePlot({ label: '모델 4종 비교', table });
  showFallback(plot);
  assert.equal(table.open, true);
  assert.equal(plot.hidden, true);
  assert.equal(plot.textContent, '');
});

test('표가 없는 측정 결과는 그림 자리에 결과 문장을 적고 높이 지정을 해제합니다', () => {
  const plot = fakePlot({ label: 'WER: 14.2% 에서 4.6%' });
  showFallback(plot);
  assert.equal(plot.textContent, 'WER: 14.2% 에서 4.6%');
  assert.equal(plot.hidden, false);
  assert.equal(plot.hasAttribute('role'), false);
  assert.equal(plot.style.get('--h'), 'auto');
});

test('같은 자리에 2번 실행해도 결과가 같습니다', () => {
  const plot = fakePlot({ label: 'WER: 14.2% 에서 4.6%' });
  showFallback(plot);
  showFallback(plot);
  assert.equal(plot.textContent, 'WER: 14.2% 에서 4.6%');
});

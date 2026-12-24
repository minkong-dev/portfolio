// 목차의 "지금 읽는 절" 계산(src/scripts/toc.ts) 검사. 실행: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { currentSection } from '../src/scripts/toc.ts';

test('기준선보다 위에 있는 마지막 제목이 지금 읽는 절입니다', () => {
  assert.equal(currentSection([-900, -200, 150, 800], 270), 2);
});

test('문서 중간에 도착해서 viewport 안에 절 제목이 없어도 앞의 절을 반환합니다', () => {
  assert.equal(currentSection([-3000, -1200, 2400], 270), 1);
});

test('첫 절 제목보다 위에 있으면 -1 을 반환합니다', () => {
  assert.equal(currentSection([600, 1500], 270), -1);
});

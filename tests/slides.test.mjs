import test from 'node:test';
import assert from 'node:assert/strict';
import { slideIndex, stepIndex } from '../src/scripts/slides.ts';

test('스크롤 위치에서 가장 가까운 이미지의 순번을 구합니다', () => {
  assert.equal(slideIndex(0, 800, 3), 0);
  assert.equal(slideIndex(390, 800, 3), 0);
  assert.equal(slideIndex(410, 800, 3), 1);
  assert.equal(slideIndex(5000, 800, 3), 2);
  assert.equal(slideIndex(100, 0, 3), 0);
});

test('이전, 다음은 끝에서 반대쪽 끝으로 이어집니다', () => {
  assert.equal(stepIndex(0, -1, 3), 2);
  assert.equal(stepIndex(2, 1, 3), 0);
  assert.equal(stepIndex(1, 1, 3), 2);
});

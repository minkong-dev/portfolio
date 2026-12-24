// 실행: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { career, chapters } from '../src/lib.ts';

const p = (id, category, order, featured = false) => ({ id, data: { category, order, featured } });
const CATS = { a: { name: 'A' }, b: { name: 'B' }, c: { name: 'C' } };
const job = (projects) => ({ period: '', org: '', role: '', note: '', projects });

test('chapters 는 분야를 정의한 순서로 묶고, 프로젝트가 없는 분야는 제외합니다', () => {
  const out = chapters([p('x', 'b', 1), p('y', 'a', 1)], CATS);
  assert.deepEqual(out.map((c) => c.key), ['a', 'b']);
  assert.equal(out[0].name, 'A');
});

test('분야 안에서는 featured 가 먼저이고 그다음 order 순서입니다', () => {
  const out = chapters([p('x', 'a', 1), p('y', 'a', 3, true), p('z', 'a', 2, true), p('w', 'a', 0)], CATS);
  assert.deepEqual(out[0].projects.map((q) => q.id), ['z', 'y', 'w', 'x']);
});

test('chapters 는 입력 배열의 순서를 바꾸지 않습니다', () => {
  const input = [p('x', 'a', 2), p('y', 'a', 1)];
  chapters(input, CATS);
  assert.deepEqual(input.map((q) => q.id), ['x', 'y']);
});

test('career 는 프로젝트 이름을 문서로 바꿉니다', () => {
  const docs = [p('x', 'a', 1), p('y', 'a', 2)];
  const out = career(docs, [job(['y', 'x'])]);
  assert.deepEqual(out[0].projects, [docs[1], docs[0]]);
});

test('career 는 문서가 없는 이름이 있으면 그 이름을 담은 오류를 던집니다', () => {
  assert.throws(() => career([p('x', 'a', 1)], [job(['없는-문서'])]), /없는-문서/);
});

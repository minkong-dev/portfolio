import test from 'node:test';
import assert from 'node:assert/strict';
import { LOGOS, logo, logoGroups } from '../src/logos.ts';
import { CATEGORIES } from '../src/profile.ts';

test('스택 이름을 로고로 바꿉니다', () => {
  const found = logo('FastAPI');
  assert.ok(found.path.length > 20 && /^#[0-9A-F]{6}$/i.test(found.color));
});

test('표에 없는 이름은 로고 없이 이름만 반환합니다', () => {
  assert.deepEqual([logo('없는 기술').name, logo('없는 기술').path], ['없는 기술', '']);
});

test('표에 적은 로고는 전부 실제로 있습니다', () => {
  for (const name of Object.keys(LOGOS)) assert.ok(logo(name).path, `${name} 의 로고가 없습니다`);
});

test('문서에 적은 종류와 이름의 순서를 그대로 유지합니다', () => {
  const out = logoGroups({ MLOps: ['vLLM', 'Triton'], 서버: ['FastAPI'] });
  assert.deepEqual(out.map((g) => [g.group, g.items.map((l) => l.name)]), [['MLOps', ['vLLM', 'Triton']], ['서버', ['FastAPI']]]);
});

test('분야는 MAIN, INFRA, WEB, AX, ML, DATA, TOOLS 순서입니다', () => {
  assert.deepEqual(Object.values(CATEGORIES).map((c) => c.name), ['MAIN', 'INFRA', 'WEB', 'AX', 'ML', 'DATA', 'TOOLS']);
});

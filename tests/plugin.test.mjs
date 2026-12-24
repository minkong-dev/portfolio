// 문서 처리 플러그인(src/md/plugin.mjs) 검사. 실행: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownToHtml } from 'satteri';
import { docPlugin } from '../src/md/plugin.mjs';

const render = async (source) => (await markdownToHtml(source, { mdastPlugins: [docPlugin], features: { math: true } })).html;

test('"값 ± 값" 은 줄이 나뉘지 않게 줄바꿈 없는 공백으로 잇습니다', async () => {
  const html = await render('| AP |\n|---|\n| 87.3 ± 0.8 |\n\n차이는 -2.1 ± 7.2 입니다.\n');
  assert.match(html, /<td>87\.3\u00a0±\u00a00\.8<\/td>/);
  assert.match(html, /-2\.1\u00a0±\u00a07\.2 입니다/);
});

test('± 가 없는 글자는 그대로 둡니다', async () => {
  assert.match(await render('정확도는 75.0% 입니다.\n'), /<p>정확도는 75\.0% 입니다\.<\/p>/);
});

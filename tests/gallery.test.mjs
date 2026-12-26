// 실행: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { bodyVisuals } from '../src/md/gallery.mjs';

const F = '```';

test('본문의 이미지, 그림, 영상을 적은 순서로 전부 모읍니다', () => {
  const body = [
    '![가](./a/1.png) ![나](./a/2.png)',
    `${F}figure`, 'src: a/f.svg', F,
    '| 이름 | ![다](./a/3.jpg) |',
    `${F}video`, 'src: a/v.mp4', 'poster: a/v.jpg', F,
  ].join('\n');
  assert.deepEqual(bodyVisuals(body), [
    { image: 'a/1.png' },
    { image: 'a/2.png' },
    { figure: 'a/f.svg' },
    { image: 'a/3.jpg' },
    { video: 'a/v.mp4', poster: 'a/v.jpg' },
  ]);
});

test('코드 block 안의 이미지 표기와 차트는 모으지 않고, 같은 이미지는 1번만 모읍니다', () => {
  const body = [`${F}md`, '![예](./a/x.png)', F, `${F}chart`, 'kind: bars', F, '![가](./a/1.png)', '![가 다시](./a/1.png)'].join('\r\n');
  assert.deepEqual(bodyVisuals(body), [{ image: 'a/1.png' }]);
});

test('모든 프로젝트 문서에서 본문의 이미지가 누락되지 않습니다', () => {
  const dir = new URL('../src/content/projects/', import.meta.url);
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
    const body = readFileSync(new URL(file, dir), 'utf8');
    const written = new Set([...body.matchAll(/!\[[^\]]*\]\(\.\/([^)\s]+)\)/g)].map((m) => m[1]));
    assert.equal(bodyVisuals(body).filter((v) => v.image).length, written.size, file);
  }
});

test('같은 이미지가 뒤에 다시 나와도 처음 위치에 둡니다', () => {
  assert.deepEqual(bodyVisuals('![가](./a/1.png)\n![나](./a/2.png)\n![가](./a/1.png)').map((v) => v.image), ['a/1.png', 'a/2.png']);
});

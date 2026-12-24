// 문체 검사(scripts/style-scan.mjs) 검사. 실행: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scan } from '../scripts/style-scan.mjs';

const names = (text, only) => scan(text, only).map((h) => `${h.line}:${h.name}`);

test('문장 중간, 표의 칸, 강조 기호 앞의 반말 종결을 찾습니다', () => {
  assert.deepEqual(names('큐에 넣었다. 이후 재시도합니다.'), ['1:반말종결']);
  assert.deepEqual(names('| 지연이 줄어든다 | 유지합니다 |'), ['1:반말종결']);
  assert.deepEqual(names('**캐시를 사용한다.**'), ['1:반말종결']);
});

test('합니다체 문장과 인용 안의 반말은 반말 종결로 세지 않습니다', () => {
  assert.deepEqual(names('원칙은 "전원은 따로 공급한다"입니다. 다만 메시지를 버리지 않습니다.'), []);
});

test('독자에게 표시되는 block 은 검사하고 코드 block 은 검사하지 않습니다', () => {
  assert.deepEqual(names('```video\ncaption: 화면 녹화\n```\n```python\n# 화면\n```'), ['2:화면']);
});

test('CRLF 문서도 LF 문서와 같은 결과를 냅니다', () => {
  assert.deepEqual(names('캐시를 사용한다.\r\n다음 줄입니다.\r\n'), ['1:반말종결']);
});

test('지정한 항목만 검사하고, 없는 항목 이름은 오류입니다', () => {
  assert.deepEqual(names('화면에 A · B 를 표시합니다.', '가운뎃점'), ['1:가운뎃점']);
  assert.throws(() => scan('글', '가운데점'), /가운뎃점/);
});

test('없는 문서 이름을 지정하면 사용할 수 있는 이름을 출력하고 종료 코드 1 로 끝납니다', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../scripts/style-scan.mjs', import.meta.url)), '없는-문서'], { encoding: 'utf8', cwd: fileURLToPath(new URL('.', import.meta.url)) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /asterix/);
});

test('"아니다" 처럼 받침 ㅂ 이 없는 글자 뒤의 "니다" 는 반말 종결로 찾습니다', () => {
  assert.deepEqual(names('이 값은 실측이 아니다.'), ['1:반말종결']);
  assert.deepEqual(names('값을 반환합니다. 저장했습니다. 값이 됩니다.'), []);
});

test('마침표 뒤에 각주나 닫는 기호가 오는 문장과 느낌표로 끝나는 반말 문장을 찾습니다', () => {
  assert.deepEqual(names('캐시를 사용한다.[^1] 이후 갱신합니다.'), ['1:반말종결']);
  assert.deepEqual(names('_캐시를 사용한다._'), ['1:반말종결']);
  assert.deepEqual(names('값이 다르다! 다시 확인합니다.'), ['1:반말종결']);
});

test('여는 줄보다 짧은 fence 줄과 종류가 다른 fence 줄은 코드 block 을 닫지 않습니다', () => {
  assert.deepEqual(names('````md\n```python\n화면\n```\n````\n화면 본문'), ['6:화면']);
  assert.deepEqual(names('~~~sh\n화면\n```\n화면\n~~~\n화면'), ['6:화면']);
});

test('backtick 3개로 시작하지만 같은 줄에서 닫힌 코드는 block 의 시작으로 보지 않습니다', () => {
  assert.deepEqual(names('```js 코드``` 화면 설명\n화면'), ['1:화면', '2:화면']);
});

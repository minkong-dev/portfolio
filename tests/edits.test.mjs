// 문서 수정 목록 적용(scripts/apply-edits.mjs) 검사. 실행: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEdits, applyEdits } from '../scripts/apply-edits.mjs';

const LIST = ['<<<<', '첫 줄', '둘째 줄', '====', '바꾼 줄', '>>>>', '', '<<<<', 'A', '====', 'B', 'C', '>>>>', ''].join('\n');

test('수정 목록에서 여러 줄 원문과 여러 줄 수정문을 읽습니다', () => {
  assert.deepEqual(parseEdits(LIST), [['첫 줄\n둘째 줄', '바꾼 줄'], ['A', 'B\nC']]);
});

test('">>>>" 로 끝나지 않은 수정 목록은 오류입니다', () => {
  assert.throws(() => parseEdits('<<<<\nA\n====\nB\n'));
});

test('원문이 1번 있으면 수정문으로 교체합니다', () => {
  const { out, errors } = applyEdits('가 나 다', [['나', '라']]);
  assert.equal(out, '가 라 다');
  assert.deepEqual(errors, []);
});

test('원문이 없거나 2번 있으면 오류로 보고하고 그 쌍은 적용하지 않습니다', () => {
  const { out, errors } = applyEdits('가 나 나', [['나', '라'], ['마', '바']]);
  assert.equal(out, '가 나 나');
  assert.equal(errors.length, 2);
});

test('수정문의 "$" 는 글자 그대로 들어갑니다', () => {
  assert.equal(applyEdits('거리 d', [['d', '$d$ 와 $&']]).out, '거리 $d$ 와 $&');
});

test('파일 앞의 BOM 과 구분 줄 끝의 공백이 있어도 쌍을 읽습니다', () => {
  assert.deepEqual(parseEdits('\uFEFF<<<< \r\nA\r\n====\t\r\nB\r\n>>>>  \r\n'), [['A', 'B']]);
});

test('쌍 밖에 글자가 있거나, 쌍이 끝나기 전에 "<<<<" 가 오거나, 쌍이 없으면 오류입니다', () => {
  assert.throws(() => parseEdits('메모\n<<<<\nA\n====\nB\n>>>>\n'), /1행/);
  assert.throws(() => parseEdits('<<<<\nA\n====\nB\n<<<<\nC\n====\nD\n>>>>\n'), /5행/);
  assert.throws(() => parseEdits('\n\n'));
});

test('원문의 횟수는 수정 전 문서에서 셉니다', () => {
  assert.deepEqual(applyEdits('가 나', [['가', '나 다'], ['나', '라']]), { out: '나 다 라', errors: [] });
  const { out, errors } = applyEdits('가', [['가', '나'], ['나', '다']]);
  assert.equal(out, '가');
  assert.equal(errors.length, 1);
});

test('원문끼리 겹치면 오류로 보고하고 문서를 수정하지 않습니다', () => {
  const { out, errors } = applyEdits('가나다', [['가나', 'X'], ['나다', 'Y']]);
  assert.equal(out, '가나다');
  assert.equal(errors.length, 1);
});

test('오류가 1건이라도 있으면 다른 쌍도 적용하지 않습니다', () => {
  const { out, errors } = applyEdits('가 나', [['가', 'A'], ['없음', 'B']]);
  assert.equal(out, '가 나');
  assert.equal(errors.length, 1);
});

test('원문이나 수정문에 구분 줄과 같은 줄이 있으면 오류입니다', () => {
  assert.throws(() => parseEdits('<<<<\n제목\n====\n본문\n====\n수정문\n>>>>\n'), /5행/);
  assert.throws(() => parseEdits('<<<<\nA\n>>>>\n'), /3행/);
});

test('"constructor" 같은 객체 기본 속성 이름과 같은 줄도 본문으로 읽습니다', () => {
  assert.deepEqual(parseEdits('<<<<\nconstructor\n====\ntoString\n>>>>\n'), [['constructor', 'toString']]);
});

// 수정 목록 파일의 (원문, 수정문) 쌍을 문서 1개에 적용합니다.
//   node scripts/apply-edits.mjs <문서 경로> <수정 목록 파일>
// 수정 목록 형식: "<<<<" 줄, 원문, "====" 줄, 수정문, ">>>>" 줄을 반복합니다.
// 원문의 횟수와 위치는 수정 전 문서에서 확인합니다. 원문이 정확히 1번 있지 않거나 다른 쌍의 원문과 겹치는 쌍이
// 1개라도 있으면 아무것도 쓰지 않고 종료 코드 1로 끝납니다.
import { readFileSync, writeFileSync } from 'node:fs';

// 구분 줄마다 [그 줄이 올 수 있는 위치, 그 줄 다음의 위치] 입니다. 위치는 쌍 밖(null), 원문(before), 수정문(after) 입니다.
const NEXT = { '<<<<': [null, 'before'], '====': ['before', 'after'], '>>>>': ['after', null] };

// ponytail: 원문과 수정문에는 구분 줄과 같은 줄("<<<<", "====", ">>>>")을 쓸 수 없고, 있으면 오류로 중단합니다.
// Markdown 의 "====" 밑줄 제목 같은 줄을 수정해야 하면 구분 줄의 escape 표기를 추가합니다.
export function parseEdits(text) {
  const pairs = [];
  let side = null, before = [], after = [];
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, i) => {
    const mark = line.trimEnd();
    const fail = (why) => { throw new Error(`수정 목록 ${i + 1}행: ${why}`); };
    const step = Object.hasOwn(NEXT, mark) ? NEXT[mark] : null;
    if (step) {
      if (side !== step[0]) fail(`"${mark}" 줄이 순서에 맞지 않습니다. 순서는 "<<<<", 원문, "====", 수정문, ">>>>" 입니다.`);
      if (mark === '<<<<') { before = []; after = []; }
      if (mark === '>>>>') pairs.push([before.join('\n'), after.join('\n')]);
      side = step[1];
    } else if (side === 'before') before.push(line);
    else if (side === 'after') after.push(line);
    else if (mark !== '') fail('"<<<<" 와 ">>>>" 사이가 아닌 위치에 글자가 있습니다.');
  });
  if (side !== null) throw new Error('수정 목록이 ">>>>" 로 끝나지 않았습니다.');
  if (pairs.length === 0) throw new Error('수정 목록에 쌍이 없습니다.');
  return pairs;
}

/** s 가 doc 에 나오는 시작 위치를 전부 반환합니다. 서로 겹치는 위치도 포함합니다. */
const positions = (doc, s) => {
  const found = [];
  for (let at = doc.indexOf(s); at !== -1; at = doc.indexOf(s, at + 1)) found.push(at);
  return found;
};

export function applyEdits(doc, pairs) {
  const errors = [];
  const spots = [];
  pairs.forEach(([before, after], i) => {
    const found = before === '' ? [] : positions(doc, before);
    if (before === '') errors.push(`${i + 1}번: 원문이 비어 있습니다`);
    else if (found.length !== 1) errors.push(`${i + 1}번: 원문이 ${found.length}번 있습니다: ${before.slice(0, 60)}`);
    else spots.push({ at: found[0], end: found[0] + before.length, after, no: i + 1 });
  });
  spots.sort((a, b) => a.at - b.at);
  spots.forEach((s, k) => {
    if (k > 0 && s.at < spots[k - 1].end) errors.push(`${s.no}번: 원문이 ${spots[k - 1].no}번의 원문과 겹칩니다`);
  });
  if (errors.length) return { out: doc, errors };
  let out = '', pos = 0;
  for (const s of spots) { out += doc.slice(pos, s.at) + s.after; pos = s.end; }
  return { out: out + doc.slice(pos), errors };
}

if (process.argv[1] && process.argv[1].endsWith('apply-edits.mjs')) {
  const [docPath, editsPath] = process.argv.slice(2);
  const doc = readFileSync(docPath, 'utf8');
  if (doc.includes('\r\n')) throw new Error(docPath + ': CRLF');
  const pairs = parseEdits(readFileSync(editsPath, 'utf8'));
  const { out, errors } = applyEdits(doc, pairs);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
  writeFileSync(docPath, out);
  console.log(`${docPath}: ${pairs.length}건 적용`);
}

// writing-style 의 search 패턴과 voice.md 6절의 금지 표현을 프로젝트 문서에서 찾습니다. 수정하지 않습니다.
//   node scripts/style-scan.mjs              문서별 건수 표
//   node scripts/style-scan.mjs <slug>       그 문서의 해당 줄 목록과 건수
//   node scripts/style-scan.mjs <slug> 화면  그 문서에서 지정한 항목만
// 코드 block(python, bash 등)은 검사하지 않고, 독자에게 표시되는 block(plugin.mjs 의 BLOCKS)은 검사합니다.
// 글자 패턴만 비교하므로 금지 표현이 아닌 줄도 출력합니다. 출력된 줄은 사람이 읽고 판단합니다.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BLOCKS } from '../src/md/plugin.mjs';

const DIR = fileURLToPath(new URL('../src/content/projects/', import.meta.url));

// "~다" 로 끝난 문장입니다. 문장 끝은 마침표, 물음표, 느낌표, 쌍점과 표의 칸 구분(|), 줄 끝으로 판정합니다.
const PLAIN_END = /([가-힣]?)([가-힣])다(?:[.?!:](?=[\s)"'”’\]<*_~|]|\[\^|$)|[)*"'”’_~]*\s*(?:\||$))/g;
// "합니다", "습니다" 처럼 받침 ㅂ 뒤의 "니다" 는 합니다체이므로 제외합니다. 받침 ㅂ 은 음절 코드의 종성 번호 17 입니다.
const polite = (prev, last) => last === '니' && prev !== '' && (prev.charCodeAt(0) - 0xAC00) % 28 === 17;
// 조사 "마다", "보다" 로 끝난 표의 칸과 줄은 문장이 아니므로 제외합니다.
const particle = (m) => (m[2] === '마' || m[2] === '보') && !/[.?!:]/.test(m[0]);

// 항목마다 정규식 또는 (줄) => boolean 함수입니다.
export const RULES = {
  화면: /화면/,
  순화어: /받아쓰|낱말|인공지능|군더더기/,
  순한글동사: /고치|고쳤|고친|지우|지웠|돌려주|앉히|틀린|넘기|넘긴|떼고|뗀|거르는|비우/,
  조어: /붙박이|걸치기|나눠쓰기|낭독기|되묻기|말풍선|통로|뒷단|처리기|그림작가|메뉴판|정본|바탕|물려받|굽는|굽지|꾸러미|잠금 파일|이름 풀이|떨어뜨리|찔러|뜰 때|채워진다/,
  대명사: /그것|이것|이 안|여기서/,
  어림수량: /여럿|몇몇|일부|많은|하나둘|몇 번|몇 개/,
  채울말: /적절한|필요한 경우|가능한/,
  이력: /처음에는|예전에는|검토했|바꿨다|변경 이력/,
  흐름기호: /→|⇒|->/,
  줄표: /—/,
  가운뎃점: /·/,
  반말종결: (line) => [...line.matchAll(PLAIN_END)].some((m) => !polite(m[1], m[2]) && !particle(m)),
};
const matches = (rule, line) => (typeof rule === 'function' ? rule(line) : rule.test(line));

/** 문서 글에서 금지 표현이 있는 줄을 [{ line, name, text }] 로 반환합니다. only 를 지정하면 그 항목만 검사합니다. */
export function scan(text, only) {
  if (only && !Object.hasOwn(RULES, only)) throw new Error(`항목 "${only}" 가 없습니다. 사용할 수 있는 이름: ${Object.keys(RULES).join(', ')}`);
  const hits = [];
  let fence = null; // 열려 있는 코드 block 의 { mark: 여는 줄의 기호, lang: 이름 }
  text.split(/\r?\n/).forEach((line, i) => {
    const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fence === null) {
      // backtick 으로 여는 줄은 이름 부분에 backtick 이 없어야 합니다. 있으면 같은 줄에서 닫힌 코드입니다.
      if (m && !(m[1][0] === '`' && m[2].includes('`'))) { fence = { mark: m[1], lang: m[2].trim().split(/\s+/)[0] }; return; }
    } else {
      // 닫는 줄은 여는 줄과 같은 기호이고, 길이가 같거나 길고, 뒤에 글자가 없어야 합니다.
      if (m && m[1][0] === fence.mark[0] && m[1].length >= fence.mark.length && m[2].trim() === '') { fence = null; return; }
      if (!Object.hasOwn(BLOCKS, fence.lang)) return;
    }
    for (const [name, rule] of Object.entries(RULES)) {
      if ((!only || name === only) && matches(rule, line)) hits.push({ line: i + 1, name, text: line.trim() });
    }
  });
  return hits;
}

if (process.argv[1] && process.argv[1].endsWith('style-scan.mjs')) {
  const [slug, only] = process.argv.slice(2);
  const all = readdirSync(DIR).filter((x) => x.endsWith('.md')).map((x) => x.slice(0, -3));
  if (slug && !all.includes(slug)) {
    console.error(`문서 "${slug}" 가 없습니다. 사용할 수 있는 이름: ${all.join(', ')}`);
    process.exit(1);
  }
  const table = (slug ? [slug] : all).map((s) => {
    const hits = scan(readFileSync(`${DIR}${s}.md`, 'utf8'), only);
    if (slug) {
      hits.forEach((h) => console.log(`${h.line} [${h.name}] ${h.text.slice(0, 190)}`));
      console.log(`${s}: ${hits.length}건`);
    }
    return { 문서: s, ...Object.fromEntries(Object.keys(RULES).map((k) => [k, hits.filter((h) => h.name === k).length])) };
  });
  if (!slug) console.table(table);
}

// 메인 페이지의 경력, 설명, 담당 범위가 적은 줄바꿈(\n)에서만 줄이 바뀌는지, 작은 카드의 글이 이미지와 겹치지 않는지 viewport 별로 검사합니다. 어긋나면 종료 코드 1 입니다.
//   npm run dev 를 실행한 상태에서 node scripts/lines.mjs [주소]
import { chromium } from 'playwright-core';

const URL_HOME = process.argv[2] ?? 'http://localhost:3000/';
// 폭 620px 이하에서는 적은 줄바꿈을 쓰지 않으므로 검사하지 않습니다.
const SIZES = [
  [640, 900], [861, 1000], [981, 800], [1100, 800], [1279, 800], [1280, 720], [1366, 650], [1440, 900], [1536, 730],
  [1920, 950], [1920, 1080], [2048, 1040], [2240, 1150], [2560, 1000], [2560, 1300], [3440, 1300], [3840, 2000],
];

const measure = () => {
  const page = document.documentElement;
  const texts = [...document.querySelectorAll('.what p, .sum, .scope li')].map((el) => {
    const lines = [];
    const range = document.createRange();
    const node = el.firstChild;
    let top = null;
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getClientRects()[0];
      if (!rect?.width) continue;
      if (top === null || Math.abs(rect.top - top) > rect.height / 2) lines.push('');
      top = rect.top;
      lines[lines.length - 1] += node.data[i];
    }
    const clean = (list) => list.map((line) => line.trim()).filter(Boolean).join('\n');
    return { shown: clean(lines), written: clean(node.data.split('\n')), px: parseFloat(getComputedStyle(el).fontSize) };
  });
  return {
    count: texts.length,
    broken: texts.filter((t) => t.shown !== t.written),
    minPx: Math.min(...texts.map((t) => t.px)),
    overlap: [...document.querySelectorAll('.mini')].filter((el) => {
      const bottoms = [...el.querySelectorAll('.slides, .slide-nav')].map((part) => part.getBoundingClientRect().bottom);
      return Math.max(...bottoms) > el.querySelector('h4').getBoundingClientRect().top;
    }).length,
    overflowX: page.scrollWidth - page.clientWidth,
    tall: [...document.querySelectorAll('.career, .entry, .minis')]
      .map((el) => Math.round(el.getBoundingClientRect().height - innerHeight)).filter((over) => over > 0),
  };
};

const WORKERS = 4;
const browser = await chromium.launch({ channel: 'chrome' });

const check = async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(URL_HOME);
  await page.evaluate(() => document.fonts.ready);
  const r = await page.evaluate(measure);
  await page.close();
  const ok = r.count > 0 && r.broken.length === 0 && r.overlap === 0 && r.overflowX <= 0;
  const head = [ok ? 'ok  ' : 'FAIL', `${width}x${height}`, `글 ${r.count}개`, `이미지와 겹친 카드 ${r.overlap}개`, `최소 글자 ${r.minPx.toFixed(1)}px`, `viewport 보다 긴 구간 ${r.tall.join(', ') || '없음'}`].join(' ');
  return { ok, text: [head, ...r.broken.map((t) => `     ${t.shown.replaceAll('\n', ' / ')}`)].join('\n') };
};

try {
  const results = [];
  const queue = [...SIZES.entries()];
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) results[job[0]] = await check(job[1]);
  }));
  for (const r of results) console.log(r.text);
  if (results.some((r) => !r.ok)) process.exitCode = 1;
} finally {
  await browser.close();
}

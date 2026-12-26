// 문서(Markdown) 처리 플러그인입니다.
//   $...$, $$...$$            KaTeX 수식
//   ```chart / figure / video / seq / diagram   YAML 을 읽어 HTML 로 바꿉니다 (charts.mjs, blocks.mjs)
//   [글자](./<문서 이름>.md)   다른 프로젝트 문서로 가는 링크를 사이트 주소로 바꿉니다
//   87.3 ± 0.8                폭이 좁은 표에서 세 줄로 나뉘지 않게 ± 양쪽을 줄바꿈 없는 공백으로 바꿉니다
import { defineMdastPlugin } from 'satteri';
import katex from 'katex';
import { parse } from 'yaml';
import { renderChart } from './charts.mjs';
import { renderDiagram, renderFigure, renderSeq, renderVideo } from './blocks.mjs';
import { BASE } from '../../site.config.mjs';

const DOC_LINK = /^\.\/([a-z0-9-]+)\.md(#.*)?$/;

const tex = (value, displayMode) => ({ type: 'html', value: katex.renderToString(value, { displayMode, throwOnError: false }) });
// 독자에게 표시되는 block 의 이름과 변환 함수입니다. scripts/style-scan.mjs 가 검사 대상 block 을 이 이름으로 정합니다.
export const BLOCKS = { chart: renderChart, figure: renderFigure, video: renderVideo, seq: renderSeq, diagram: renderDiagram };

export const docPlugin = defineMdastPlugin({
  name: 'doc-blocks',
  math(node, ctx) {
    ctx.replaceNode(node, tex(node.value, true));
  },
  inlineMath(node, ctx) {
    ctx.replaceNode(node, tex(node.value, false));
  },
  text(node, ctx) {
    if (node.value.includes(' ± ')) ctx.replaceNode(node, { ...node, value: node.value.replaceAll(' ± ', '\u00a0±\u00a0') });
  },
  link(node, ctx) {
    const m = DOC_LINK.exec(node.url ?? '');
    if (m) ctx.replaceNode(node, { ...node, url: `${BASE}/p/${m[1]}/${m[2] ?? ''}` });
  },
  code(node, ctx) {
    const render = BLOCKS[node.lang];
    if (!render) return;
    let html;
    try {
      html = render(parse(node.value));
    } catch (error) {
      // 차트 1개가 잘못되면 빌드를 멈춥니다. 빈 자리로 배포되는 것보다 낫습니다.
      throw new Error(`${ctx.fileURL?.pathname ?? '문서'} 의 \`\`\`${node.lang} 블록을 그리지 못했습니다: ${error.message}\n${node.value.slice(0, 200)}`);
    }
    ctx.replaceNode(node, { type: 'html', value: html });
  },
});

// 문서 본문에서 메인 페이지 카드의 미리보기에 넣을 이미지, 그림(SVG), 영상을 적은 순서로 모읍니다.
import { parse } from 'yaml';

const TOKEN = /^```([\w-]*)[^\n]*\n([\s\S]*?)^```[ \t]*$|!\[[^\]]*\]\(\.\/([^)\s]+)\)/gm;

const toVisual = ([, lang, code, path]) => {
  if (path) return { image: path };
  if (lang !== 'figure' && lang !== 'video') return null;
  const spec = parse(code);
  return lang === 'figure' ? { figure: spec.src } : { video: spec.src, poster: spec.poster };
};

const visualKey = (visual) => visual.video ?? visual.figure ?? visual.image;

/** 같은 파일은 처음 나온 위치에 1번만 남깁니다. */
export const uniqueVisuals = (visuals, key = visualKey) => {
  const keys = visuals.map(key);
  return visuals.filter((_, i) => keys.indexOf(keys[i]) === i);
};

/** 경로는 src/content/projects/ (영상은 public/media/) 기준입니다. */
export const bodyVisuals = (body) => uniqueVisuals([...body.replaceAll('\r\n', '\n').matchAll(TOKEN)].map(toVisual).filter(Boolean));

// 실제 화면 캡처를 사이트용 이미지로 가공합니다. 가릴 영역은 원본 픽셀 좌표로 적습니다.
//   node scripts/shots.mjs            가공 결과를 src/content/projects/<slug>/ 에 저장
//   node scripts/shots.mjs --debug    가릴 영역을 빨간 테두리로만 표시해 .shots/debug/ 에 저장
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { JOBS } from './shots.config.mjs';

const debug = process.argv.includes('--debug');
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

async function blurPatch(src, [x, y, w, h], sigma) {
  // 가장자리가 번져 글자 윤곽이 남지 않도록, 영역을 작게 줄였다가 다시 키운 뒤 blur 를 적용합니다.
  const patch = await sharp(src).extract({ left: x, top: y, width: w, height: h })
    .resize(Math.max(2, Math.round(w / 24)), Math.max(2, Math.round(h / 24)), { fit: 'fill' })
    .resize(w, h, { fit: 'fill', kernel: 'cubic' }).blur(sigma).png().toBuffer();
  return { input: patch, left: x, top: y };
}

for (const job of JOBS) {
  if (only && !job.out.includes(only)) continue;
  const meta = await sharp(job.src).metadata();
  const rects = job.hide ?? [];
  let layers;
  if (debug) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${meta.width}" height="${meta.height}">${rects
      .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(255,0,0,.18)" stroke="red" stroke-width="2"/>`).join('')}</svg>`;
    layers = [{ input: Buffer.from(svg), left: 0, top: 0 }];
  } else {
    layers = await Promise.all(rects.map((r) => blurPatch(job.src, r, job.sigma ?? 9)));
  }
  let img = sharp(await sharp(job.src).composite(layers).png().toBuffer());
  if (job.crop) img = img.extract({ left: job.crop[0], top: job.crop[1], width: job.crop[2], height: job.crop[3] });
  if (job.width) img = img.resize({ width: job.width, withoutEnlargement: true });
  const out = debug ? join(ROOT, '.shots/debug', job.out.replace(/\//g, '_')) : join(ROOT, 'src/content/projects', job.out);
  await mkdir(dirname(out), { recursive: true });
  await img.png({ compressionLevel: 9 }).toFile(out);
  console.log(debug ? 'debug' : 'saved', job.out);
}

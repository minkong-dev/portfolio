import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { docPlugin } from './src/md/plugin.mjs';
import { BASE, SITE } from './site.config.mjs';

export default defineConfig({
  site: SITE,
  base: BASE || '/',
  // 개발 서버에서 페이지 아래에 표시되는 개발 도구 막대를 끕니다. 캡처와 검수 때 내용을 가립니다.
  devToolbar: { enabled: false },
  markdown: {
    processor: satteri({ features: { math: true }, mdastPlugins: [docPlugin] }),
    shikiConfig: { theme: 'github-light' },
  },
});

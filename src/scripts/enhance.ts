// 차트 그리기 코드의 지연 로딩, 이미지 확대, 목차의 현재 위치 표시입니다.
import { currentSection } from './toc';
import { showFallback } from './plot-fallback.ts';

// 차트: 차트가 있는 페이지에서만 그리기 코드(charts.ts 와 ECharts)를 내려받습니다.
if (document.querySelector('.plot[data-chart]')) {
  import('./charts')
    .then((m) => m.mountCharts())
    .catch((error) => {
      // 그리기 코드를 내려받지 못해도 값을 읽을 수 있게, 그리지 못한 자리를 표와 결과 문장으로 표시합니다.
      console.error('차트 코드를 불러오지 못했습니다:', error);
      document.querySelectorAll<HTMLElement>('.plot[data-chart]').forEach((plot) => {
        if (!plot.querySelector('canvas')) showFallback(plot);
      });
    });
}

// 이미지 확대: 문서 안의 그림을 누르면 원본 크기로 엽니다. 대표 이미지의 currentSrc 는 표시 폭에 맞춰 고른 축소본이므로 원본 주소인 src 를 씁니다.
const zoom = document.createElement('dialog');
zoom.className = 'zoom';
const big = document.createElement('img');
zoom.append(big);
document.body.append(zoom);
zoom.addEventListener('click', () => zoom.close());
document.addEventListener('click', (e) => {
  const img = (e.target as Element | null)?.closest?.('.prose p > img, [data-zoom]') as HTMLImageElement | null;
  if (!img) return;
  big.src = img.src;
  big.alt = img.alt;
  zoom.showModal();
});

// 목차: 지금 읽는 절을 표시합니다. 링크로 문서 중간에 도착해도 맞게 표시하려고 절 제목의 위치로 계산합니다.
const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc a')];
const heads = [...document.querySelectorAll<HTMLElement>('.prose h2[id]')];
if (links.length && heads.length) {
  const byId = new Map(links.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  let queued = false;
  const mark = () => {
    queued = false;
    const head = heads[currentSection(heads.map((h) => h.getBoundingClientRect().top), innerHeight * 0.3)];
    const on = head && byId.get(head.id);
    links.forEach((a) => a.classList.toggle('on', a === on));
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(mark);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  mark();
}

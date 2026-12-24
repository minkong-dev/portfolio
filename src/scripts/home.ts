// 메인 페이지: 스크롤이 멈추면 구간의 시작 위치로 맞추고, 분야 띠에 현재 분야를 표시하고, viewport 에 들어온 영상을 재생합니다.
import { guideTarget, toScreens } from './guide.ts';
import { slideIndex, stepIndex } from './slides.ts';

// ---------- 스크롤 유도 ----------
// 마우스나 터치패드를 쓰는 넓은 viewport 에서만 동작합니다. 좁은 viewport 에서는 카드가 viewport 보다 길어서 맞출 구간이 없습니다.
const guided = matchMedia('(min-width: 981px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const stops = [...document.querySelectorAll<HTMLElement>('[data-stop]')];

const screens = () => {
  const page = document.documentElement;
  return toScreens(
    stops.map((el) => {
      const top = el.getBoundingClientRect().top + scrollY;
      return { y: Math.max(0, Math.round(top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0))), top: Math.round(top) };
    }),
    page.scrollHeight - innerHeight,
    page.scrollHeight,
  );
};

let lastY = scrollY;
let direction = 0;
let target: number | null = null;
// 직전에 멈춘 위치. 여기서부터 움직인 거리로 멀리 이동했는지 판단합니다.
let restY = scrollY;

const settle = () => {
  const y = scrollY;
  // 맞추는 이동이 끝났으면 그대로 둡니다. 방문자가 도중에 다시 스크롤했으면 그 위치에서 새로 계산합니다.
  const arrived = target !== null && Math.abs(y - target) <= 2;
  target = null;
  const to = arrived || !guided.matches ? null : guideTarget(screens(), y, direction, innerHeight, Math.abs(y - restY));
  if (to === null || Math.abs(to - y) <= 1) {
    restY = y;
    return;
  }
  target = to;
  scrollTo({ top: to, behavior: 'smooth' });
};

// scrollend 가 없는 브라우저에서는 스크롤 이벤트가 끊긴 뒤 조금 기다렸다가 계산합니다.
const SETTLE_WAIT_MS = 140;
let timer = 0;
addEventListener(
  'scroll',
  () => {
    if (scrollY !== lastY) {
      direction = Math.sign(scrollY - lastY);
      lastY = scrollY;
    }
    if (!('onscrollend' in window)) {
      clearTimeout(timer);
      timer = setTimeout(settle, SETTLE_WAIT_MS);
    }
  },
  { passive: true },
);
if ('onscrollend' in window) addEventListener('scrollend', settle);

// ---------- 분야 띠의 현재 분야 ----------
// viewport 높이의 40% 지점에 걸친 분야가 현재 분야입니다. home.css 의 view-timeline-inset 과 같은 위치입니다.
const READING_LINE = '-40% 0px -59% 0px';
const links = new Map([...document.querySelectorAll<HTMLAnchorElement>('.fields a')].map((a) => [a.hash.slice(1), a]));
const current = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const link = links.get(entry.target.id);
      if (entry.isIntersecting) link?.setAttribute('aria-current', 'location');
      else link?.removeAttribute('aria-current');
    }
  },
  { rootMargin: READING_LINE },
);
document.querySelectorAll('.chapter').forEach((chapter) => current.observe(chapter));

// ---------- 영상 ----------
// 절반 이상 보일 때 소리 없이 재생하고, viewport 를 벗어나면 멈춥니다. 방문자가 직접 멈춘 영상은 다시 재생하지 않습니다.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const stoppedByVisitor = new WeakSet<Element>();
  const pausedHere = new WeakSet<Element>();
  const player = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          if (stoppedByVisitor.has(video)) continue;
          pausedHere.delete(video);
          // 브라우저가 자동 재생을 막으면 그대로 두고, 방문자가 재생 조작부로 재생합니다.
          video.play().catch(() => undefined);
        } else if (!video.paused) {
          pausedHere.add(video);
          video.pause();
        }
      }
    },
    { threshold: 0.5 },
  );
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((video) => {
    video.addEventListener('pause', () => {
      if (!pausedHere.has(video) && !video.ended) stoppedByVisitor.add(video);
    });
    video.addEventListener('play', () => stoppedByVisitor.delete(video));
    player.observe(video);
  });
}

// ---------- 큰 카드의 이미지 넘기기 ----------
// 이전, 다음 버튼과 점을 누르면 그 이미지로 이동하고, 손가락으로 넘기면 점이 따라 바뀝니다.
for (const media of document.querySelectorAll<HTMLElement>('.entry-media')) {
  const slides = media.querySelector<HTMLElement>('[data-slides]');
  const dots = [...media.querySelectorAll<HTMLElement>('[data-dot]')];
  if (!slides || dots.length < 2) continue;
  const current = () => slideIndex(slides.scrollLeft, slides.clientWidth, dots.length);
  const go = (index: number) => slides.scrollTo({ left: slides.clientWidth * index, behavior: 'smooth' });
  dots.forEach((dot, index) => dot.addEventListener('click', () => go(index)));
  media.querySelectorAll<HTMLElement>('[data-step]').forEach((button) => button.addEventListener('click', () => go(stepIndex(current(), Number(button.dataset.step), dots.length))));
  slides.addEventListener('scroll', () => dots.forEach((dot, index) => (index === current() ? dot.setAttribute('aria-current', 'true') : dot.removeAttribute('aria-current'))), { passive: true });
}

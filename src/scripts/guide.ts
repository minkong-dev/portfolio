// 메인 페이지의 스크롤 유도 계산. 스크롤이 멈추면, 움직이던 방향에 있는 구간의 시작 위치로 맞춥니다.
// 구간은 스크롤이 맞춰 멈추는 단위입니다(구역, 분야의 첫 카드, 큰 카드, 작은 카드 묶음).
// CSS scroll-snap 은 휠을 1 ~ 3칸 굴리면 제자리로 되돌려서(Chromium 기준 viewport 높이의 1/3 이내) 쓰지 않았습니다.

// 구간 1개. y 는 그 구간에 맞췄을 때의 스크롤 위치, end 는 그 구간의 내용이 끝나는 문서 안의 위치입니다.
export type Screen = { y: number; end: number };

// viewport 보다 긴 구간에서는, 이웃 구간의 시작이 viewport 높이의 이 비율 안으로 들어왔을 때만 맞춥니다.
const NEAR = 0.25;
// 구간이 viewport 보다 이만큼(px) 길어도 들어가는 구간으로 봅니다. 배율이 125% 인 기기처럼 viewport 높이가 소수이면 위치를 반올림하면서 1px 차이가 생깁니다.
const SLACK = 2;

// 멈춤 위치 목록을 구간 목록으로 바꿉니다. stops 의 y 는 맞출 스크롤 위치, top 은 요소의 문서 안의 위치입니다.
export const toScreens = (stops: readonly { y: number; top: number }[], maxScroll: number, pageHeight: number): Screen[] => {
  const tops = new Map<number, number>();
  for (const stop of stops) {
    const y = Math.min(stop.y, maxScroll);
    tops.set(y, Math.min(tops.get(y) ?? Infinity, stop.top));
  }
  const sorted = [...tops].sort((a, b) => a[0] - b[0]);
  return sorted.map(([y], i) => ({ y, end: sorted[i + 1]?.[1] ?? pageHeight }));
};

// 스크롤이 y 에서 멈췄고 마지막에 dir 방향(아래 +1, 위 -1)으로 움직였을 때 맞출 스크롤 위치. 맞추지 않으면 null 입니다.
// moved 는 직전에 멈춘 위치에서 y 까지 움직인 거리입니다.
export const guideTarget = (screens: readonly Screen[], y: number, dir: number, viewport: number, moved = 0): number | null => {
  const i = screens.filter((screen) => screen.y <= y + 1).length - 1;
  const here = screens[i];
  if (!here || dir === 0 || Math.abs(y - here.y) <= 1) return null;
  const next = screens[i + 1];
  // viewport 에 다 들어가는 구간은 중간에 멈추지 않게 하고, viewport 보다 긴 구간은 그 안에서 자유롭게 읽게 둡니다.
  const fits = here.end - here.y <= viewport + SLACK;
  const nearStart = y - here.y < viewport * NEAR;
  const nearNext = next !== undefined && next.y - y < viewport * NEAR;
  // 페이지 내 찾기나 스크롤 막대로 멀리 움직인 경우에는 방향대로 다음 구간으로 보내지 않고 가까운 쪽으로 맞춥니다. 보내면 도착한 내용이 viewport 밖으로 나갑니다.
  if (moved >= viewport) {
    if (!fits) return nearStart ? here.y : nearNext ? next.y : null;
    return next && next.y - y < y - here.y ? next.y : here.y;
  }
  if (dir < 0) return fits || nearStart ? here.y : null;
  return next && (fits || nearNext) ? next.y : null;
};

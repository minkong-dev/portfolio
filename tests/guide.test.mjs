// 메인 페이지에서 스크롤이 멈춘 뒤 맞춰 줄 위치 계산(src/scripts/guide.ts) 검사. 실행: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guideTarget, toScreens } from '../src/scripts/guide.ts';

const VIEW = 900;
// 구간 3개: 0 ~ 900(viewport 에 들어감), 900 ~ 3000(viewport 보다 김), 3000 ~ 3900(viewport 에 들어감)
const SCREENS = [{ y: 0, end: 900 }, { y: 900, end: 3000 }, { y: 3000, end: 3900 }];

test('viewport 에 들어가는 구간에서 아래로 움직이면 다음 구간의 시작으로 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 100, 1, VIEW), 900);
  assert.equal(guideTarget(SCREENS, 700, 1, VIEW), 900);
});

test('viewport 에 들어가는 구간에서 위로 움직이면 그 구간의 시작으로 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 800, -1, VIEW), 0);
  assert.equal(guideTarget(SCREENS, 3400, -1, VIEW), 3000);
});

test('viewport 보다 긴 구간 안에서는 맞추지 않습니다', () => {
  assert.equal(guideTarget(SCREENS, 1500, 1, VIEW), null);
  assert.equal(guideTarget(SCREENS, 1500, -1, VIEW), null);
});

test('긴 구간에서도 다음 구간의 시작이 viewport 높이의 1/4 안으로 들어오면 그 시작으로 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 2800, 1, VIEW), 3000);
  assert.equal(guideTarget(SCREENS, 2700, 1, VIEW), null);
});

test('긴 구간에서 위로 움직일 때는 시작에서 viewport 높이의 1/4 안일 때만 그 시작으로 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 1000, -1, VIEW), 900);
  assert.equal(guideTarget(SCREENS, 1200, -1, VIEW), null);
});

test('이미 구간의 시작에 있거나, 방향이 없거나, 마지막 구간에서 아래로 움직이면 맞추지 않습니다', () => {
  assert.equal(guideTarget(SCREENS, 900, 1, VIEW), null);
  assert.equal(guideTarget(SCREENS, 100, 0, VIEW), null);
  assert.equal(guideTarget(SCREENS, 3000.4, 1, VIEW), null);
  assert.equal(guideTarget([], 100, 1, VIEW), null);
});

// 페이지 내 찾기나 스크롤 막대로 멀리 이동한 경우입니다. 방향대로 다음 구간으로 보내면 도착한 내용이 viewport 밖으로 나갑니다.
test('한 번에 viewport 높이 이상 움직였으면 방향과 무관하게 가까운 구간의 시작으로 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 3200, 1, VIEW, 2000), 3000);
  assert.equal(guideTarget(SCREENS, 300, 1, VIEW, 2700), 0);
  assert.equal(guideTarget(SCREENS, 600, -1, VIEW, 2400), 900);
});

test('멀리 움직여서 긴 구간 안에 도착하면 이웃 구간의 시작이 viewport 높이의 1/4 안일 때만 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 1500, 1, VIEW, 1500), null);
  assert.equal(guideTarget(SCREENS, 1000, 1, VIEW, 1000), 900);
  assert.equal(guideTarget(SCREENS, 2900, -1, VIEW, 1000), 3000);
});

// 배율이 125% 인 기기에서는 viewport 높이가 소수(예: 730.4px)여서, 위치를 반올림하면 구간이 1px 길게 계산됩니다.
test('구간이 viewport 보다 2px 까지 길어도 viewport 에 들어가는 구간으로 봅니다', () => {
  const screens = [{ y: 0, end: 731 }, { y: 731, end: 1463 }, { y: 1461, end: 2195 }];
  assert.equal(guideTarget(screens, 100, 1, 730), 731);
  assert.equal(guideTarget(screens, 831, 1, 730), 1461);
  // 세 번째 구간은 4px 길어서 긴 구간입니다.
  assert.equal(guideTarget(screens, 1761, -1, 730), null);
});

test('움직인 거리가 viewport 높이보다 짧으면 방향대로 맞춥니다', () => {
  assert.equal(guideTarget(SCREENS, 100, 1, VIEW, 100), 900);
  assert.equal(guideTarget(SCREENS, 100, 1, VIEW, 899), 900);
});

test('toScreens 는 멈춤 위치를 순서대로 정리하고, 같은 위치는 1개로 합치고, 끝 위치를 다음 요소의 위치로 정합니다', () => {
  const screens = toScreens([{ y: 900, top: 954 }, { y: 0, top: 0 }, { y: 900, top: 900 }, { y: 2000, top: 2054 }], 5000, 2600);
  assert.deepEqual(screens, [{ y: 0, end: 900 }, { y: 900, end: 2054 }, { y: 2000, end: 2600 }]);
});

test('toScreens 는 스크롤할 수 있는 끝보다 아래의 멈춤 위치를 끝 위치로 당깁니다', () => {
  assert.deepEqual(toScreens([{ y: 0, top: 0 }, { y: 1500, top: 1500 }], 1200, 2100), [{ y: 0, end: 1500 }, { y: 1200, end: 2100 }]);
});

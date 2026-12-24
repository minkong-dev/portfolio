// 큰 카드의 이미지 넘기기에 쓰는 계산입니다.
/** 가로 스크롤 위치에서 가장 가까운 이미지의 순번(0부터)을 구합니다. */
export const slideIndex = (left: number, width: number, count: number): number => (width > 0 ? Math.min(count - 1, Math.max(0, Math.round(left / width))) : 0);
/** 이전(-1), 다음(1)으로 이동한 순번입니다. 끝에서는 반대쪽 끝으로 이어집니다. */
export const stepIndex = (current: number, step: number, count: number): number => (current + step + count) % count;

// 목차에 표시할 절의 순번을 반환합니다. tops 는 절 제목의 viewport 위쪽 기준 위치(px)이고 문서 순서입니다.
// 기준선(line)보다 위에 있는 마지막 제목이 지금 읽는 절입니다. 그런 제목이 없으면 -1 을 반환합니다.
export const currentSection = (tops: number[], line: number): number => tops.findLastIndex((top) => top <= line);

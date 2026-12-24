// 차트를 그리지 못한 자리의 대체 표시입니다. 그리기 코드(charts.ts)를 내려받지 못한 경우에도 써야 해서 따로 둡니다.

/** 그림 자리(.plot)를 값으로 바꿉니다. 표가 있으면 표를 펼치고 빈 자리를 숨기고, 표가 없으면(측정 결과) 자리에 결과 문장을 적습니다. */
export function showFallback(plot: HTMLElement): void {
  const table = plot.closest('figure')?.querySelector<HTMLDetailsElement>('details.c-table');
  if (table) {
    table.open = true;
    plot.hidden = true;
    return;
  }
  // 결과 문장은 aria-label 에 있습니다. 글자로 적은 뒤에는 그림이 아니므로 role 을 삭제하고, 그림 높이 대신 글자 높이를 따르게 합니다.
  plot.removeAttribute('role');
  plot.style.setProperty('--h', 'auto');
  plot.textContent = plot.getAttribute('aria-label');
}

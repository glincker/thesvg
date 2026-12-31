/** The button in the next row up or down closest to this one, so an ad cell cannot skew the move. */
export function verticalNeighbor(buttons: HTMLElement[], from: HTMLElement, step: 1 | -1): HTMLElement | null {
  const origin = from.getBoundingClientRect();
  let best: { node: HTMLElement; rows: number; across: number } | null = null;
  for (const node of buttons) {
    const rect = node.getBoundingClientRect();
    const rows = (rect.top - origin.top) * step;
    if (rows <= 0) continue;
    const across = Math.abs(rect.left - origin.left);
    if (!best || rows < best.rows || (rows === best.rows && across < best.across)) best = { node, rows, across };
  }
  return best?.node ?? null;
}

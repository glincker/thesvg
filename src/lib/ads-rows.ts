export const AD_CELL = "ad";

/** Rows for a virtualized grid, with one ad cell: second-to-last of the first row, or its own row when narrow. */
export function adRows<T>(items: T[], columns: number, ad = true): (T | typeof AD_CELL)[][] {
  const narrow = columns < 4;
  const cells: (T | typeof AD_CELL)[] = [...items];
  if (ad && !narrow && items.length > 0) cells.splice(Math.min(columns - 2, items.length), 0, AD_CELL);
  const rows: (T | typeof AD_CELL)[][] = [];
  for (let i = 0; i < cells.length; i += columns) rows.push(cells.slice(i, i + columns));
  if (ad && narrow && items.length > 0) rows.splice(Math.min(2, rows.length), 0, [AD_CELL]);
  return rows;
}

export function parseResultLimit(value: string, fallback: number): number {
  if (!/^\+?\d+$/.test(value.trim())) return fallback;
  const limit = Number(value);
  return Number.isSafeInteger(limit) && limit > 0 ? limit : fallback;
}

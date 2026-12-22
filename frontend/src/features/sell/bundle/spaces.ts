// What the seller types for "how much space" becomes a whole number of bundles: a multiple of `step`
// (the listings one bundle adds), at least one bundle and at most `maxUnits`. Junk becomes one bundle.
export function snapSpaces(raw: string, step: number, maxUnits: number): number {
  const n = Number.parseInt(raw, 10);
  const units = Number.isFinite(n) ? Math.ceil(n / step) : 1;
  return Math.min(Math.max(units, 1), maxUnits) * step;
}

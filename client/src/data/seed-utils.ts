/**
 * Deterministic helpers for the mock dataset. Everything derives from fixed seeds
 * and a fixed reference date, so the data is identical on every load (no Math.random
 * in the data itself — only the simulated network latency is random).
 */

/** Small seeded PRNG (mulberry32). Same seed → same sequence, always. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element using a PRNG. */
export function pick<T>(arr: readonly T[], r: () => number): T {
  return arr[Math.floor(r() * arr.length)]!;
}

/** Pick `n` distinct elements (or all, if n exceeds the pool). */
export function pickSome<T>(arr: readonly T[], n: number, r: () => number): T[] {
  const pool = [...arr];
  const out: T[] = [];
  const count = Math.min(n, pool.length);
  for (let i = 0; i < count; i++) {
    out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]!);
  }
  return out;
}

/** Integer in [min, max] inclusive. */
export function intBetween(min: number, max: number, r: () => number): number {
  return min + Math.floor(r() * (max - min + 1));
}

/** Fixed reference "now" for the whole dataset: 2024-07-15T09:00:00Z. */
export const BASE_TIME = Date.UTC(2024, 6, 15, 9, 0, 0);

const DAY_MS = 86_400_000;

/** ISO string offset back from BASE_TIME by the given days/minutes. */
export function isoAgo(daysAgo: number, minutesAgo = 0): string {
  return new Date(BASE_TIME - daysAgo * DAY_MS - minutesAgo * 60_000).toISOString();
}

/** ISO string offset forward from BASE_TIME by the given days. */
export function isoAhead(daysAhead: number): string {
  return new Date(BASE_TIME + daysAhead * DAY_MS).toISOString();
}

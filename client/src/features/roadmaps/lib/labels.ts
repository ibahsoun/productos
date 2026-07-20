import type { RoadmapStatus } from '@productos/shared';
import { REFERENCE_NOW } from '@/lib/format';

/** Sort weight (ascending = planned → shipped). */
export const ROADMAP_STATUS_ORDER: Record<RoadmapStatus, number> = {
  planned: 0,
  in_progress: 1,
  shipped: 2,
};

/** "in_progress" → "In progress". */
export function humanize(value: string): string {
  const spaced = value.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Chronological index for a "Q{n} {year}" label (e.g. "Q3 2024" → 2024*4 + 2) so the
 * timeline columns order correctly across year boundaries. Unparseable → +Infinity
 * (sorts last).
 */
export function quarterIndex(quarter: string): number {
  const m = /^Q([1-4])\s+(\d{4})$/.exec(quarter.trim());
  if (!m) return Number.POSITIVE_INFINITY;
  return Number(m[2]) * 4 + (Number(m[1]) - 1);
}

/**
 * The "current" quarter derived from the dataset's reference now (REFERENCE_NOW),
 * NOT the real clock — the seeded items are anchored to 2024, so a real-date marker
 * would never line up. Same lesson the Calendar view hit.
 */
export function currentQuarter(): string {
  const q = Math.floor(REFERENCE_NOW.getMonth() / 3) + 1;
  return `Q${q} ${REFERENCE_NOW.getFullYear()}`;
}

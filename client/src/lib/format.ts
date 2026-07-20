import { format, formatDistanceStrict, parseISO } from 'date-fns';
import { BASE_TIME } from '@/data/seed-utils';

/**
 * Shared formatting helpers. Relative times are computed against the dataset's
 * reference date (mock data is anchored there, not real time) so "x ago" reads
 * correctly while we're on mock data.
 */
/**
 * The dataset's reference "now" (BASE_TIME). While the app runs on mock data, treat
 * this as today — relative times are measured against it and date-anchored views
 * (e.g. the Tasks calendar) open on its month so the seeded data is visible.
 */
export const REFERENCE_NOW = new Date(BASE_TIME);

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatCurrency(amount: number): string {
  return compactCurrency.format(amount);
}

/** e.g. "2 days ago". */
export function relativeTime(iso: string): string {
  return formatDistanceStrict(parseISO(iso), REFERENCE_NOW, { addSuffix: true });
}

/** e.g. "July 2024". */
export function monthLabel(date: Date): string {
  return format(date, 'MMMM yyyy');
}

/** e.g. "Nov 12". */
export function shortDate(iso: string): string {
  return format(parseISO(iso), 'MMM d');
}

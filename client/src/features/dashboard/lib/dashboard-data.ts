import { format, formatDistanceStrict, parseISO } from 'date-fns';
import { BASE_TIME } from '@/data/seed-utils';

/**
 * Dashboard presentation helpers. The chart/widget series themselves are computed
 * server-side now (see the /dashboard endpoint); this file only holds the formatting
 * helpers and the shared shapes the dashboard hooks/components reference.
 */

/** The dataset's reference "now" (seed data is anchored here, not real time). */
export const REFERENCE_NOW = new Date(BASE_TIME);

/** Multi-line progress series, keyed by series name (server-computed). */
export interface ProgressSeries {
  data: Array<Record<string, number | string>>;
  keys: string[];
}

/** An upcoming deadline row (server-computed). */
export interface DeadlineItem {
  id: string;
  label: string;
  kind: 'Project' | 'Roadmap';
  date: string;
}

/** Relative time against the dataset reference (e.g. "14 minutes ago"). */
export function relativeTime(iso: string): string {
  return formatDistanceStrict(parseISO(iso), REFERENCE_NOW, { addSuffix: true });
}

/** Short calendar label, e.g. "Nov 12". */
export function shortDate(iso: string): string {
  return format(parseISO(iso), 'MMM d');
}

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatCurrency(amount: number): string {
  return compactCurrency.format(amount);
}

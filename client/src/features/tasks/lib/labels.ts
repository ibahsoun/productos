import { CheckCircle2, Circle, Eye, Timer, type LucideIcon } from 'lucide-react';
import type { Priority, TaskStatus } from '@productos/shared';

/** Sort weight for priority (ascending = low → urgent). */
export const PRIORITY_ORDER: Record<Priority, number> = {
  low: 0,
  medium: 1,
  high: 2,
  urgent: 3,
};

/** Per-status display metadata: workflow order, label, and a group icon. */
export const TASK_STATUS_META: Record<
  TaskStatus,
  { order: number; label: string; icon: LucideIcon }
> = {
  todo: { order: 0, label: 'Todo', icon: Circle },
  in_progress: { order: 1, label: 'In progress', icon: Timer },
  review: { order: 2, label: 'Review', icon: Eye },
  done: { order: 3, label: 'Done', icon: CheckCircle2 },
};

/** "in_progress" → "In progress". */
export function humanize(value: string): string {
  const spaced = value.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

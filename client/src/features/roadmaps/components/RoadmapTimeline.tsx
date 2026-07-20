import { useMemo } from 'react';
import type { RoadmapItem } from '@productos/shared';
import { cn } from '@/lib/utils';
import { ROADMAP_STATUS_ORDER, currentQuarter, quarterIndex } from '../lib/labels';
import { RoadmapItemCard } from './RoadmapItemCard';

interface RoadmapTimelineProps {
  items: RoadmapItem[];
  onOpen: (item: RoadmapItem) => void;
}

/**
 * Quarter-column timeline. Columns are the distinct quarters present in the data,
 * ordered chronologically; the current quarter (from REFERENCE_NOW, not the real
 * clock) is marked. Items within a column sort by status then release date.
 */
export function RoadmapTimeline({ items, onOpen }: RoadmapTimelineProps) {
  const nowQuarter = currentQuarter();

  const columns = useMemo(() => {
    const byQuarter = new Map<string, RoadmapItem[]>();
    for (const item of items) {
      const bucket = byQuarter.get(item.quarter);
      if (bucket) bucket.push(item);
      else byQuarter.set(item.quarter, [item]);
    }
    return [...byQuarter.entries()]
      .sort(([a], [b]) => quarterIndex(a) - quarterIndex(b))
      .map(([quarter, list]) => ({
        quarter,
        items: list.sort(
          (a, b) =>
            ROADMAP_STATUS_ORDER[a.status] - ROADMAP_STATUS_ORDER[b.status] ||
            a.endDate.localeCompare(b.endDate),
        ),
      }));
  }, [items]);

  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {columns.map(({ quarter, items: colItems }) => {
        const isCurrent = quarter === nowQuarter;
        return (
          <section
            key={quarter}
            aria-label={quarter}
            className={cn(
              'flex min-w-[17rem] flex-1 flex-col rounded-lg border bg-muted/30',
              isCurrent ? 'border-primary ring-1 ring-primary' : 'border-border',
            )}
          >
            <header className="flex items-center gap-2 border-b border-border px-3 py-2.5">
              <h2 className="font-label text-xs font-semibold uppercase tracking-[0.02em] text-foreground">
                {quarter}
              </h2>
              {isCurrent && (
                <span
                  className="rounded-full px-2 py-0.5 font-label text-[10px] font-medium uppercase tracking-[0.02em]"
                  style={{
                    color: 'var(--primary)',
                    backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)',
                  }}
                >
                  Current
                </span>
              )}
              <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-muted px-1.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                {colItems.length}
              </span>
            </header>

            <div className="flex flex-1 flex-col gap-2 p-2">
              {colItems.map((item) => (
                <RoadmapItemCard key={item.id} item={item} onOpen={onOpen} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

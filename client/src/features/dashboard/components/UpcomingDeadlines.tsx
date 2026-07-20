import { CalendarClock } from 'lucide-react';
import { Widget } from '@/components/Widget';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { useUpcomingDeadlines } from '../api/useDashboard';
import { relativeTime, shortDate } from '../lib/dashboard-data';

export function UpcomingDeadlines() {
  const deadlines = useUpcomingDeadlines();
  const loading = deadlines.isLoading;
  const items = deadlines.data ?? [];

  return (
    <Widget
      title="Upcoming Deadlines"
      icon={CalendarClock}
      error={deadlines.isError}
      onRetry={() => deadlines.refetch()}
    >
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={CalendarClock} title="Nothing due soon" />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((item) => {
            const [month, day] = shortDate(item.date).split(' ');
            return (
              <li key={`${item.kind}-${item.id}`} className="flex items-center gap-3 py-2.5">
                <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-md bg-accent">
                  <span className="font-label text-[10px] uppercase tracking-[0.02em] text-muted-foreground">
                    {month}
                  </span>
                  <span className="text-sm font-semibold tabular-nums leading-none">{day}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.kind} · {relativeTime(item.date)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Widget>
  );
}

import { useMemo } from 'react';
import { Bug as BugIcon } from 'lucide-react';
import { parseISO } from 'date-fns';
import { Widget } from '@/components/Widget';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { SeverityBadge, SeverityDot } from '@/components/ui/status-badge';
import { useLatestBugs } from '../api/useDashboard';
import { relativeTime } from '../lib/dashboard-data';

export function LatestBugs() {
  const bugs = useLatestBugs();

  const items = useMemo(() => {
    return [...(bugs.data ?? [])]
      .sort((a, b) => parseISO(b.createdAt).getTime() - parseISO(a.createdAt).getTime())
      .slice(0, 5);
  }, [bugs.data]);

  return (
    <Widget title="Latest Bugs" icon={BugIcon} error={bugs.isError} onRetry={() => bugs.refetch()}>
      {bugs.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={BugIcon} title="No bugs reported" description="Nice and clean." />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((bug) => (
            <li key={bug.id} className="flex items-center gap-3 py-2.5">
              <SeverityDot severity={bug.severity} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{bug.title}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {bug.key} · {relativeTime(bug.createdAt)}
                </p>
              </div>
              <SeverityBadge severity={bug.severity} />
            </li>
          ))}
        </ul>
      )}
    </Widget>
  );
}

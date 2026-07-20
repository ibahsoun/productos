import { useMemo } from 'react';
import { Activity as ActivityIcon } from 'lucide-react';
import { Widget } from '@/components/Widget';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { useActivity } from '../api/useDashboard';
import { useTeamMembers } from '@/features/team/api/useTeam';
import { relativeTime } from '../lib/dashboard-data';

export function RecentActivity() {
  const activity = useActivity();
  const team = useTeamMembers();
  const loading = activity.isLoading || team.isLoading;

  const memberName = useMemo(() => {
    const map = new Map((team.data ?? []).map((m) => [m.id, m.name]));
    return (id: string) => map.get(id) ?? 'Someone';
  }, [team.data]);

  const items = activity.data ?? [];

  return (
    <Widget
      title="Recent Activity"
      icon={ActivityIcon}
      error={activity.isError}
      onRetry={() => activity.refetch()}
    >
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={ActivityIcon} title="No recent activity" />
      ) : (
        <ul className="space-y-1">
          {items.map((item) => {
            const name = memberName(item.actorId);
            return (
              <li key={item.id} className="flex gap-3 py-1.5">
                <Avatar name={name} className="size-7 text-[10px]" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">
                    <span className="font-medium">{name}</span>{' '}
                    <span className="text-muted-foreground">{item.summary}</span>
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {relativeTime(item.createdAt)}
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

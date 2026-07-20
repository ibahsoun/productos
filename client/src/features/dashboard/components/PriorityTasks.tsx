import { useMemo } from 'react';
import { Flame } from 'lucide-react';
import { parseISO } from 'date-fns';
import type { Priority } from '@productos/shared';
import { Widget } from '@/components/Widget';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { PriorityBadge } from '@/components/ui/status-badge';
import { usePriorityTasks } from '../api/useDashboard';
import { useTeamMembers } from '@/features/team/api/useTeam';

const ORDER: Record<Priority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export function PriorityTasks() {
  const tasks = usePriorityTasks();
  const team = useTeamMembers();
  const loading = tasks.isLoading || team.isLoading;

  const memberName = useMemo(() => {
    const map = new Map((team.data ?? []).map((m) => [m.id, m.name]));
    return (id?: string) => (id ? (map.get(id) ?? 'Unassigned') : 'Unassigned');
  }, [team.data]);

  const items = useMemo(() => {
    return [...(tasks.data ?? [])]
      .filter((t) => t.status !== 'done' && (t.priority === 'urgent' || t.priority === 'high'))
      .sort((a, b) => {
        if (ORDER[a.priority] !== ORDER[b.priority]) return ORDER[a.priority] - ORDER[b.priority];
        const ad = a.dueDate ? parseISO(a.dueDate).getTime() : Infinity;
        const bd = b.dueDate ? parseISO(b.dueDate).getTime() : Infinity;
        return ad - bd;
      })
      .slice(0, 5);
  }, [tasks.data]);

  return (
    <Widget title="Priority Tasks" icon={Flame} error={tasks.isError} onRetry={() => tasks.refetch()}>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={Flame} title="No high-priority tasks" />
      ) : (
        <ul className="divide-y divide-border">
          {items.map((task) => (
            <li key={task.id} className="flex items-center gap-3 py-2.5">
              <span className="font-mono text-[11px] text-muted-foreground">{task.key}</span>
              <p className="min-w-0 flex-1 truncate text-sm font-medium">{task.title}</p>
              <PriorityBadge priority={task.priority} />
              <Avatar
                name={memberName(task.assigneeId)}
                className="size-6 text-[10px]"
              />
            </li>
          ))}
        </ul>
      )}
    </Widget>
  );
}

import { useMemo, useState } from 'react';
import { CalendarClock, Clock, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import type { Task, TaskStatus } from '@productos/shared';
import { TASK_STATUSES } from '@productos/shared';
import { PriorityBadge } from '@/components/ui/status-badge';
import { Avatar } from '@/components/ui/avatar';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/menu';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { shortDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { TASK_STATUS_META } from '../lib/labels';
import { useUpdateTask, useDeleteTask } from '../api/useTaskMutations';

interface TaskListViewProps {
  tasks: Task[];
  memberName: (id: string) => string;
  projectName: (id: string) => string;
  onOpenTask: (task: Task) => void;
}

/** List view: tasks grouped by status, each group a stack of dense rows. */
export function TaskListView({ tasks, memberName, projectName, onOpenTask }: TaskListViewProps) {
  const groups = useMemo(() => {
    const byStatus = new Map<TaskStatus, Task[]>(TASK_STATUSES.map((s) => [s, []]));
    for (const task of tasks) byStatus.get(task.status)?.push(task);
    return TASK_STATUSES.map((status) => ({ status, items: byStatus.get(status)! }));
  }, [tasks]);

  return (
    <div className="space-y-6">
      {groups.map(({ status, items }) => {
        if (items.length === 0) return null;
        const meta = TASK_STATUS_META[status];
        const Icon = meta.icon;
        return (
          <section key={status} aria-label={meta.label}>
            <div className="flex items-center gap-2 px-1 pb-2">
              <Icon className="size-4" style={{ color: `var(--task-${tokenKey(status)}-fg)` }} />
              <h2 className="font-label text-xs font-medium uppercase tracking-[0.02em] text-muted-foreground">
                {meta.label}
              </h2>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {items.length}
              </span>
            </div>
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              {items.map((task, i) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  memberName={memberName}
                  projectName={projectName}
                  onOpenTask={onOpenTask}
                  divider={i > 0}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Maps the enum value to its index.css token segment (in_progress → inprogress). */
function tokenKey(status: TaskStatus): string {
  return status === 'in_progress' ? 'inprogress' : status;
}

function TaskRow({
  task,
  memberName,
  projectName,
  onOpenTask,
  divider,
}: {
  task: Task;
  memberName: (id: string) => string;
  projectName: (id: string) => string;
  onOpenTask: (task: Task) => void;
  divider: boolean;
}) {
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent/50',
        divider && 'border-t border-border',
      )}
    >
      <button
        type="button"
        onClick={() => onOpenTask(task)}
        aria-label={`Open ${task.key}: ${task.title}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="hidden w-16 shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground sm:block">
          {task.key}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground">{task.title}</span>
            {task.labels.length > 0 && (
              <span className="hidden shrink-0 items-center gap-1 md:flex">
                {task.labels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {label}
                  </span>
                ))}
              </span>
            )}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {projectName(task.projectId)}
          </span>
        </span>

        <PriorityBadge priority={task.priority} />

        {task.dueDate && (
          <span className="hidden shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums text-muted-foreground lg:flex">
            <CalendarClock className="size-3.5" />
            {shortDate(task.dueDate)}
          </span>
        )}

        {typeof task.estimatedHours === 'number' && (
          <span className="hidden shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums text-muted-foreground xl:flex">
            <Clock className="size-3.5" />
            {task.estimatedHours}h
          </span>
        )}

        {task.assigneeId ? (
          <span title={memberName(task.assigneeId)} className="shrink-0">
            <Avatar name={memberName(task.assigneeId)} className="size-6" />
          </span>
        ) : (
          <span
            className="size-6 shrink-0 rounded-full border border-dashed border-border"
            aria-hidden
          />
        )}
      </button>

      <Menu
        ariaLabel={`Actions for ${task.key}`}
        align="end"
        triggerClassName="inline-flex size-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-4"
        trigger={<MoreHorizontal />}
        contentClassName="min-w-[12rem]"
      >
        <MenuItem onClick={() => onOpenTask(task)}>
          <Pencil /> Edit details
        </MenuItem>
        <MenuSeparator />
        <MenuLabel>Move to</MenuLabel>
        {TASK_STATUSES.filter((s) => s !== task.status).map((s) => (
          <MenuItem key={s} onClick={() => updateTask.mutate({ id: task.id, patch: { status: s } })}>
            {TASK_STATUS_META[s].label}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem
          className="text-destructive hover:bg-destructive/10 hover:text-destructive [&_svg]:text-destructive"
          onClick={() => setConfirmOpen(true)}
        >
          <Trash2 /> Delete task
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          deleteTask.mutate(task.id);
        }}
        title="Delete task?"
        description={`${task.key} · ${task.title}`}
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

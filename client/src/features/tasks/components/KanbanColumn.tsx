import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Task, TaskStatus } from '@productos/shared';
import { cn } from '@/lib/utils';
import { TASK_STATUS_META } from '../lib/labels';
import { SortableKanbanCard } from './KanbanCard';

/** Maps the enum value to its index.css token segment (in_progress → inprogress). */
function tokenKey(status: TaskStatus): string {
  return status === 'in_progress' ? 'inprogress' : status;
}

interface KanbanColumnProps {
  status: TaskStatus;
  taskIds: string[];
  taskMap: Map<string, Task>;
  assigneeName: (id: string) => string;
  projectName: (id: string) => string;
  onOpenTask: (task: Task) => void;
}

export function KanbanColumn({
  status,
  taskIds,
  taskMap,
  assigneeName,
  projectName,
  onOpenTask,
}: KanbanColumnProps) {
  // The column itself is droppable so cards can be dropped into the empty gap.
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = TASK_STATUS_META[status];
  const fg = `var(--task-${tokenKey(status)}-fg)`;
  const bg = `var(--task-${tokenKey(status)}-bg)`;

  return (
    <section
      aria-label={meta.label}
      className="flex max-h-full min-w-[16rem] flex-1 flex-col rounded-lg border border-border bg-muted/30"
    >
      <header className="flex items-center gap-2 px-3 py-2.5">
        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: fg }} aria-hidden />
        <h2 className="font-label text-xs font-medium uppercase tracking-[0.02em]" style={{ color: fg }}>
          {meta.label}
        </h2>
        <span
          className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] tabular-nums"
          style={{ color: fg, backgroundColor: bg }}
        >
          {taskIds.length}
        </span>
      </header>

      <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
        <ul
          ref={setNodeRef}
          className={cn(
            'flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto rounded-b-lg p-2 transition-colors',
            isOver && 'bg-accent/40',
          )}
        >
          {taskIds.map((id) => {
            const task = taskMap.get(id);
            if (!task) return null;
            return (
              <SortableKanbanCard
                key={id}
                task={task}
                assigneeName={assigneeName}
                projectName={projectName}
                onOpenTask={onOpenTask}
              />
            );
          })}
          {taskIds.length === 0 && (
            <li className="flex flex-1 items-center justify-center rounded-md border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
              Drop tasks here
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

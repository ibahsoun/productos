import type { CSSProperties } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CalendarClock, Clock } from 'lucide-react';
import type { Task } from '@productos/shared';
import { PriorityBadge } from '@/components/ui/status-badge';
import { Avatar } from '@/components/ui/avatar';
import { shortDate } from '@/lib/format';
import { cn } from '@/lib/utils';

interface CardData {
  task: Task;
  assigneeName: (id: string) => string;
  projectName: (id: string) => string;
}

/** Presentational card body — reused by the sortable card and the drag overlay. */
export function KanbanCardBody({ task, assigneeName, projectName }: CardData) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{task.key}</span>
        <PriorityBadge priority={task.priority} />
      </div>

      <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-foreground">
        {task.title}
      </p>
      <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
        {projectName(task.projectId)}
      </p>

      {task.labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.labels.map((label) => (
            <span
              key={label}
              className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-muted-foreground">
          {task.dueDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" />
              {shortDate(task.dueDate)}
            </span>
          )}
          {typeof task.estimatedHours === 'number' && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {task.estimatedHours}h
            </span>
          )}
        </div>
        {task.assigneeId ? (
          <span title={assigneeName(task.assigneeId)} className="shrink-0">
            <Avatar name={assigneeName(task.assigneeId)} className="size-6" />
          </span>
        ) : (
          <span
            className="size-6 shrink-0 rounded-full border border-dashed border-border"
            aria-hidden
          />
        )}
      </div>
    </>
  );
}

const cardClass =
  'rounded-md border border-border bg-card p-3 text-left transition-shadow duration-motion ease-motion focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/**
 * Sortable Kanban card. The whole card is the drag handle (pointer + keyboard); a
 * plain click (no drag past the 5px activation threshold) opens the detail sheet.
 */
export function SortableKanbanCard({
  onOpenTask,
  ...props
}: CardData & { onOpenTask: (task: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.task.id,
  });

  const style: CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    transition,
  };

  return (
    <li ref={setNodeRef} style={style} className={cn(isDragging && 'opacity-40')}>
      <div
        aria-label={`Task ${props.task.key}: ${props.task.title}`}
        className={cn(cardClass, 'cursor-grab hover:shadow-md active:cursor-grabbing')}
        onClick={() => onOpenTask(props.task)}
        {...attributes}
        {...listeners}
      >
        <KanbanCardBody {...props} />
      </div>
    </li>
  );
}

/** Static lifted card rendered inside the DragOverlay — picked-up tilt + lift (visual only). */
export function KanbanCardOverlay(props: CardData) {
  return (
    <div className={cn(cardClass, 'rotate-2 scale-[1.02] cursor-grabbing shadow-2xl ring-1 ring-ring')}>
      <KanbanCardBody {...props} />
    </div>
  );
}

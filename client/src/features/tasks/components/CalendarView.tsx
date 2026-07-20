import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { CalendarOff, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Task } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { REFERENCE_NOW, monthLabel } from '@/lib/format';
import { cn } from '@/lib/utils';

const DAY_KEY = 'yyyy-MM-dd';
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** Priority dot color (token-driven, matches PriorityBadge hues). */
function priorityColor(priority: Task['priority']): string {
  return `var(--priority-${priority})`;
}

interface CalendarViewProps {
  tasks: Task[];
  onOpenTask: (task: Task) => void;
}

/**
 * Month grid (date-fns). Tasks sit on their due dates; "today" (the dataset's
 * reference now) is highlighted. Tasks without a due date collect in an
 * "Unscheduled" tray below the grid. Fed by the page-level filters.
 */
export function CalendarView({ tasks, onOpenTask }: CalendarViewProps) {
  const [month, setMonth] = useState<Date>(() => startOfMonth(REFERENCE_NOW));

  const { scheduled, unscheduled } = useMemo(() => {
    const byDay = new Map<string, Task[]>();
    const none: Task[] = [];
    for (const task of tasks) {
      if (!task.dueDate) {
        none.push(task);
        continue;
      }
      const key = format(parseISO(task.dueDate), DAY_KEY);
      const bucket = byDay.get(key);
      if (bucket) bucket.push(task);
      else byDay.set(key, [task]);
    }
    return { scheduled: byDay, unscheduled: none };
  }, [tasks]);

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
    const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [month]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold tracking-tight">{monthLabel(month)}</h2>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMonth(startOfMonth(REFERENCE_NOW))}>
            Today
          </Button>
          <div className="inline-flex items-center rounded-md border border-border p-0.5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setMonth((m) => subMonths(m, 1))}
              className="inline-flex size-7 items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth((m) => addMonths(m, 1))}
              className="inline-flex size-7 items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal scroll on narrow screens so the 7-day grid stays readable, not crushed. */}
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <div className="min-w-[44rem]">
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS.map((d) => (
            <div
              key={d}
              className="px-2 py-2 text-center font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = format(day, DAY_KEY);
            const dayTasks = scheduled.get(key) ?? [];
            const inMonth = isSameMonth(day, month);
            const isToday = isSameDay(day, REFERENCE_NOW);
            return (
              <div
                key={key}
                aria-label={format(day, 'MMMM d, yyyy')}
                className={cn(
                  'min-h-[7rem] border-b border-r border-border p-1.5 last:border-r-0 [&:nth-child(7n)]:border-r-0',
                  !inMonth && 'bg-muted/30',
                )}
              >
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span
                    className={cn(
                      'inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums',
                      isToday
                        ? 'bg-primary font-semibold text-primary-foreground'
                        : inMonth
                          ? 'text-foreground'
                          : 'text-muted-foreground',
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                </div>
                <div className="space-y-1">
                  {dayTasks.slice(0, 3).map((task) => (
                    <CalendarChip key={task.id} task={task} onOpenTask={onOpenTask} />
                  ))}
                  {dayTasks.length > 3 && (
                    <div className="px-1 text-[10px] font-medium text-muted-foreground">
                      +{dayTasks.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </div>

      {unscheduled.length > 0 && (
        <div className="rounded-lg border border-dashed border-border p-3">
          <div className="mb-2 flex items-center gap-2 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
            <CalendarOff className="size-3.5" />
            Unscheduled ({unscheduled.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {unscheduled.map((task) => (
              <CalendarChip key={task.id} task={task} onOpenTask={onOpenTask} inline />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CalendarChip({
  task,
  onOpenTask,
  inline,
}: {
  task: Task;
  onOpenTask: (task: Task) => void;
  inline?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpenTask(task)}
      title={task.title}
      className={cn(
        'flex items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        inline ? 'max-w-[14rem] border border-border' : 'w-full',
      )}
    >
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: priorityColor(task.priority) }}
        aria-hidden
      />
      <span className="truncate font-medium text-foreground">{task.title}</span>
    </button>
  );
}

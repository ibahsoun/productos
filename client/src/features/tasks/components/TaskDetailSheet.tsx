import { forwardRef, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { parseISO, format } from 'date-fns';
import { Pencil, Trash2 } from 'lucide-react';
import type { Task, TeamMember } from '@productos/shared';
import { PRIORITIES, TASK_STATUSES } from '@productos/shared';
import { Sheet } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Markdown } from '@/components/Markdown';
import { cn } from '@/lib/utils';
import { PriorityBadge, TaskStatusBadge } from '@/components/ui/status-badge';
import { humanize, TASK_STATUS_META } from '../lib/labels';
import { useUpdateTask, useDeleteTask } from '../api/useTaskMutations';
import { useCurrentMember } from '@/features/team/api/useTeam';

interface TaskDetailSheetProps {
  task: Task | null;
  open: boolean;
  onClose: () => void;
  members: TeamMember[];
  projectName: (id: string) => string;
}

/** ISO due date → yyyy-MM-dd for a <input type="date">. */
const toDateInput = (iso?: string) => (iso ? format(parseISO(iso), 'yyyy-MM-dd') : '');

/**
 * Task detail side panel. Opens from any view (List / Kanban / Calendar). Every field
 * is editable and auto-saves through useUpdateTask (optimistic), so the change shows
 * immediately in the view rendered underneath as well as here.
 */
export function TaskDetailSheet({ task, open, onClose, members, projectName }: TaskDetailSheetProps) {
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const currentMember = useCurrentMember();
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Local buffers for the free-text fields (committed on blur). Discrete fields
  // (selects, date) commit immediately on change.
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [labels, setLabels] = useState('');
  const [hours, setHours] = useState('');
  // Description shows as rendered markdown until the user clicks to edit it.
  const [editingDesc, setEditingDesc] = useState(false);

  // Re-seed buffers whenever a different task is opened.
  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? '');
    setLabels(task.labels.join(', '));
    setHours(task.estimatedHours != null ? String(task.estimatedHours) : '');
    setEditingDesc(false);
  }, [task?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!task) return null;

  const commit = (patch: Partial<Omit<Task, 'id'>>) => updateTask.mutate({ id: task.id, patch });

  const commitTitle = () => {
    const next = title.trim();
    if (next && next !== task.title) commit({ title: next });
    else if (!next) setTitle(task.title);
  };
  const commitDescription = () => {
    if (description !== (task.description ?? '')) commit({ description });
  };
  const commitLabels = () => {
    const next = labels
      .split(',')
      .map((l) => l.trim())
      .filter(Boolean);
    if (next.join('|') !== task.labels.join('|')) commit({ labels: next });
  };
  const commitHours = () => {
    const trimmed = hours.trim();
    const next = trimmed === '' ? undefined : Math.max(0, Number(trimmed));
    if (trimmed !== '' && Number.isNaN(next)) {
      setHours(task.estimatedHours != null ? String(task.estimatedHours) : '');
      return;
    }
    if (next !== task.estimatedHours) commit({ estimatedHours: next });
  };

  return (
    <>
      <Sheet
      open={open}
      onClose={onClose}
      title={task.key}
      description={projectName(task.projectId)}
      footer={
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            className="mr-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 /> Delete
          </Button>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <TaskStatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
        </div>

        <Field label="Title">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
            }}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select
              value={task.status}
              onChange={(e) => commit({ status: e.target.value as Task['status'] })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select
              value={task.priority}
              onChange={(e) => commit({ priority: e.target.value as Task['priority'] })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {humanize(p)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Assignee">
          <div className="flex items-center gap-2">
            <Select
              value={task.assigneeId ?? ''}
              onChange={(e) => commit({ assigneeId: e.target.value || undefined })}
              className="flex-1"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
            {currentMember && task.assigneeId !== currentMember.id && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={() => commit({ assigneeId: currentMember.id })}
              >
                Assign to me
              </Button>
            )}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Due date">
            <Input
              type="date"
              value={toDateInput(task.dueDate)}
              onChange={(e) =>
                commit({
                  dueDate: e.target.value
                    ? new Date(`${e.target.value}T09:00:00.000Z`).toISOString()
                    : undefined,
                })
              }
            />
          </Field>
          <Field label="Estimated hours">
            <Input
              type="number"
              min={0}
              step={1}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              onBlur={commitHours}
            />
          </Field>
        </div>

        <Field label="Labels">
          {task.labels.length > 0 && (
            <div className="mb-1.5 flex flex-wrap gap-1">
              {task.labels.map((l) => (
                <span
                  key={l}
                  className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                >
                  {l}
                </span>
              ))}
            </div>
          )}
          <Input
            value={labels}
            onChange={(e) => setLabels(e.target.value)}
            onBlur={commitLabels}
            placeholder="frontend, bug (comma separated)"
          />
        </Field>

        <div className="block">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
              Description
            </span>
            {editingDesc ? (
              <button
                type="button"
                onClick={() => {
                  commitDescription();
                  setEditingDesc(false);
                }}
                className="font-label text-[11px] font-medium uppercase tracking-[0.02em] text-primary transition-colors hover:brightness-110"
              >
                Done
              </button>
            ) : description.trim() ? (
              <button
                type="button"
                onClick={() => setEditingDesc(true)}
                className="inline-flex items-center gap-1 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-3"
              >
                <Pencil /> Edit
              </button>
            ) : null}
          </div>

          {editingDesc ? (
            <textarea
              autoFocus
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => {
                commitDescription();
                setEditingDesc(false);
              }}
              rows={8}
              placeholder="Add a description… (Markdown supported)"
              className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm leading-relaxed text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
            />
          ) : description.trim() ? (
            // div (not button) — rendered markdown may contain links; the header
            // "Edit" button is the keyboard-accessible path, this is a click shortcut.
            <div
              onClick={() => setEditingDesc(true)}
              className="w-full cursor-text overflow-hidden rounded-md border border-border bg-muted/20 px-3.5 py-3 transition-colors hover:border-ring/60"
            >
              <Markdown content={description} className="break-words [overflow-wrap:anywhere]" />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEditingDesc(true)}
              className="flex w-full items-center rounded-md border border-dashed border-input px-3.5 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-ring/60 hover:text-foreground"
            >
              Add a description…
            </button>
          )}
        </div>
      </div>
      </Sheet>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          deleteTask.mutate(task.id);
          onClose();
        }}
        title="Delete task?"
        description={`${task.key} · ${task.title}`}
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

const Select = forwardRef<HTMLSelectElement, ComponentProps<'select'>>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]',
        className,
      )}
      {...props}
    />
  ),
);
Select.displayName = 'Select';

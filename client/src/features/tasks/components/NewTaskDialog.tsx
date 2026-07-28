import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { z } from 'zod';
import type { Project, TeamMember } from '@productos/shared';
import { PRIORITIES, TASK_STATUSES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useCurrentMember } from '@/features/team/api/useTeam';
import { humanize, TASK_STATUS_META } from '../lib/labels';
import { useCreateTask } from '../api/useTaskMutations';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be 200 characters or fewer'),
  projectId: z.string().min(1, 'Pick a project'),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(PRIORITIES),
  assigneeId: z.string().optional(),
  estimatedHours: z
    .union([z.coerce.number().min(0).max(999), z.nan()])
    .optional()
    .transform((v) => (typeof v === 'number' && !Number.isNaN(v) ? v : undefined)),
  dueDate: z.string().optional(),
  labels: z.string().optional(),
});

type FormValues = z.input<typeof schema>;

interface NewTaskDialogProps {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  members: TeamMember[];
  /** Pre-select and lock the task to this project (e.g. opened from a project page). */
  defaultProjectId?: string;
}

/** "New Task" dialog (RHF + Zod). Persists via useCreateTask → survives navigation. */
export function NewTaskDialog({ open, onClose, projects, members, defaultProjectId }: NewTaskDialogProps) {
  const createTask = useCreateTask();
  const currentMember = useCurrentMember();
  const lockedProject = defaultProjectId ? projects.find((p) => p.id === defaultProjectId) : undefined;
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      projectId: defaultProjectId ?? '',
      status: 'todo',
      priority: 'medium',
      assigneeId: '',
      dueDate: '',
      labels: '',
    },
  });

  // Reset to a clean form each time the dialog opens (re-pinning the locked project).
  useEffect(() => {
    if (open) {
      reset({
        title: '',
        projectId: defaultProjectId ?? '',
        status: 'todo',
        priority: 'medium',
        assigneeId: '',
        dueDate: '',
        labels: '',
      });
    }
  }, [open, defaultProjectId, reset]);

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    createTask.mutate(
      {
        title: parsed.title,
        projectId: parsed.projectId,
        status: parsed.status,
        priority: parsed.priority,
        assigneeId: parsed.assigneeId || undefined,
        estimatedHours: parsed.estimatedHours,
        dueDate: parsed.dueDate || undefined,
        labels: parsed.labels
          ? parsed.labels
              .split(',')
              .map((l) => l.trim())
              .filter(Boolean)
          : [],
      },
      { onSuccess: onClose },
    );
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New task"
      description="Create a task in the current workspace."
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="new-task-form" size="sm" disabled={createTask.isPending}>
            {createTask.isPending && <Loader2 className="animate-spin" />}
            {createTask.isPending ? 'Creating…' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="new-task-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Implement auth flow" autoFocus />
        </Field>

        <Field label="Project" error={errors.projectId?.message}>
          {lockedProject ? (
            // Pinned to the originating project — value travels via the hidden input.
            <>
              <input type="hidden" {...register('projectId')} />
              <div className="flex h-9 w-full items-center rounded border border-input bg-muted/40 px-3 text-sm text-muted-foreground">
                {lockedProject.name}
              </div>
            </>
          ) : (
            <Select {...register('projectId')}>
              <option value="">Select a project…</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select {...register('status')}>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {TASK_STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select {...register('priority')}>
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
            <Select {...register('assigneeId')} className="flex-1">
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
            {currentMember && watch('assigneeId') !== currentMember.id && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={() => setValue('assigneeId', currentMember.id, { shouldDirty: true })}
              >
                Assign to me
              </Button>
            )}
          </div>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Due date">
            <Input type="date" {...register('dueDate')} />
          </Field>
          <Field label="Estimated hours" error={errors.estimatedHours?.message}>
            <Input type="number" min={0} step={1} {...register('estimatedHours')} placeholder="8" />
          </Field>
        </div>

        <Field label="Labels" error={errors.labels?.message}>
          <Input {...register('labels')} placeholder="frontend, bug (comma separated)" />
        </Field>
      </form>
    </Dialog>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
        {label}
      </span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </label>
  );
}

// forwardRef so RHF's register() ref reaches the underlying <select> — without it
// the field is never registered and submits as undefined.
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

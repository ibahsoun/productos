import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { Project } from '@productos/shared';
import { PRIORITIES, PROJECT_STAGES, PROJECT_STATUSES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCreateProject, useUpdateProject } from '../api/useProjects';
import { humanize, stageLabel } from '../lib/labels';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(PROJECT_STATUSES),
  priority: z.enum(PRIORITIES),
  stage: z.enum(PROJECT_STAGES),
  releaseVersion: z.coerce.number().int().min(0).max(999),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
});
type FormValues = z.input<typeof schema>;

/** yyyy-MM-dd (from <input type="date">) → ISO; falls back to `days` from now. */
function toIso(value: string | undefined, fallbackDays: number): string {
  if (value) return new Date(`${value}T09:00:00.000Z`).toISOString();
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + fallbackDays);
  return d.toISOString();
}

/** ISO → yyyy-MM-dd for a <input type="date">. */
const toDateInput = (iso?: string) => (iso ? format(parseISO(iso), 'yyyy-MM-dd') : '');

/** Empty form (create mode). */
const BLANK: FormValues = {
  name: '',
  description: '',
  status: 'planning',
  priority: 'medium',
  stage: 'concept',
  releaseVersion: 0,
  startDate: '',
  dueDate: '',
};

interface ProjectFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** When provided, the dialog edits this project instead of creating a new one. */
  project?: Project;
}

/**
 * Create / edit a project. Without `project` it creates one in the signed-in user's
 * workspace; with `project` it patches that project. Shares one form so the two flows
 * never drift.
 */
export function ProjectFormDialog({ open, onClose, project }: ProjectFormDialogProps) {
  const isEdit = Boolean(project);
  const { user } = useAuth();
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: BLANK,
  });

  // Seed the form each time it opens — from the project in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      project
        ? {
            name: project.name,
            description: project.description,
            status: project.status,
            priority: project.priority,
            stage: project.stage,
            releaseVersion: project.releaseVersion,
            startDate: toDateInput(project.startDate),
            dueDate: toDateInput(project.dueDate),
          }
        : BLANK,
    );
  }, [open, project, reset]);

  const pending = createProject.isPending || updateProject.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    // A released project is at least v1; unreleased stages have no version.
    const releaseVersion =
      parsed.stage === 'released' ? Math.max(parsed.releaseVersion, 1) : 0;
    if (project) {
      updateProject.mutate(
        {
          id: project.id,
          patch: {
            name: parsed.name,
            description: parsed.description ?? '',
            status: parsed.status,
            priority: parsed.priority,
            stage: parsed.stage,
            releaseVersion,
            startDate: toIso(parsed.startDate, 0),
            dueDate: toIso(parsed.dueDate, 30),
          },
        },
        { onSuccess: onClose },
      );
      return;
    }
    createProject.mutate(
      {
        name: parsed.name,
        description: parsed.description ?? '',
        status: parsed.status,
        priority: parsed.priority,
        progress: 0,
        stage: parsed.stage,
        releaseVersion,
        leadId: user?.id ?? '',
        memberIds: [],
        startDate: toIso(parsed.startDate, 0),
        dueDate: toIso(parsed.dueDate, 30),
      },
      { onSuccess: onClose },
    );
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit project' : 'New project'}
      description={isEdit ? 'Update this project’s details.' : 'Create a project in your workspace.'}
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Name" error={errors.name?.message}>
          <Input {...register('name')} placeholder="Apollo Revamp" autoFocus />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select {...register('status')}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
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

        <div className="grid grid-cols-2 gap-4">
          <Field label="Stage">
            <Select {...register('stage')}>
              {PROJECT_STAGES.map((s) => (
                <option key={s} value={s}>
                  {stageLabel(s)}
                </option>
              ))}
            </Select>
          </Field>
          {watch('stage') === 'released' ? (
            <Field label="Release version" error={errors.releaseVersion?.message}>
              <Input type="number" min={1} max={999} {...register('releaseVersion')} placeholder="1" />
            </Field>
          ) : (
            <div aria-hidden />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Start date">
            <Input type="date" {...register('startDate')} />
          </Field>
          <Field label="Due date">
            <Input type="date" {...register('dueDate')} />
          </Field>
        </div>

        <Field label="Description" error={errors.description?.message}>
          <textarea
            {...register('description')}
            rows={3}
            placeholder="What is this project about?"
            className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
          />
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

const Select = forwardRef<HTMLSelectElement, ComponentProps<'select'>>((props, ref) => (
  <select
    ref={ref}
    className="flex h-9 w-full rounded border border-input bg-transparent px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
    {...props}
  />
));
Select.displayName = 'Select';

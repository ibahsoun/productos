import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type { RoadmapItem } from '@productos/shared';
import { ROADMAP_STATUSES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateRoadmapItem, useUpdateRoadmapItem } from '../api/useRoadmap';
import { humanize } from '../lib/labels';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(ROADMAP_STATUSES),
  quarter: z.string().min(1, 'Quarter is required'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'Release date is required'),
  progress: z
    .number({ invalid_type_error: 'Must be a number' })
    .int()
    .min(0)
    .max(100),
});
type FormValues = z.input<typeof schema>;

/** yyyy-MM-dd (from <input type="date">) → ISO string. */
function toIso(value: string): string {
  return new Date(`${value}T09:00:00.000Z`).toISOString();
}

/** ISO → yyyy-MM-dd for a <input type="date">. */
const toDateInput = (iso?: string) => (iso ? format(parseISO(iso), 'yyyy-MM-dd') : '');

/** Quarters from Q1 2024 → Q4 2027 to cover past + near future. */
function quarterOptions(): string[] {
  const qs: string[] = [];
  for (let yr = 2024; yr <= 2027; yr++) {
    for (let q = 1; q <= 4; q++) qs.push(`Q${q} ${yr}`);
  }
  return qs;
}

const QUARTERS = quarterOptions();

const BLANK: FormValues = {
  title: '',
  description: '',
  status: 'planned',
  quarter: 'Q3 2025',
  startDate: '',
  endDate: '',
  progress: 0,
};

interface RoadmapFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** When provided, edits this item instead of creating a new one. */
  item?: RoadmapItem;
}

export function RoadmapFormDialog({ open, onClose, item }: RoadmapFormDialogProps) {
  const isEdit = Boolean(item);
  const create = useCreateRoadmapItem();
  const update = useUpdateRoadmapItem();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: BLANK,
  });

  useEffect(() => {
    if (!open) return;
    reset(
      item
        ? {
            title: item.title,
            description: item.description ?? '',
            status: item.status,
            quarter: item.quarter,
            startDate: toDateInput(item.startDate),
            endDate: toDateInput(item.endDate),
            progress: item.progress,
          }
        : BLANK,
    );
  }, [open, item, reset]);

  const pending = create.isPending || update.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      title: parsed.title,
      description: parsed.description ?? '',
      status: parsed.status,
      quarter: parsed.quarter,
      startDate: toIso(parsed.startDate),
      endDate: toIso(parsed.endDate),
      progress: parsed.progress,
    };

    if (item) {
      update.mutate({ id: item.id, patch: payload }, { onSuccess: onClose });
    } else {
      create.mutate(payload, { onSuccess: onClose });
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit roadmap item' : 'New roadmap item'}
      description={
        isEdit ? 'Update this milestone’s details.' : 'Add a milestone to your workspace roadmap.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="roadmap-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create item'}
          </Button>
        </>
      }
    >
      <form id="roadmap-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Dark mode launch" autoFocus />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status" error={errors.status?.message}>
            <Select {...register('status')}>
              {ROADMAP_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Quarter" error={errors.quarter?.message}>
            <Select {...register('quarter')}>
              {QUARTERS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Start date" error={errors.startDate?.message}>
            <Input type="date" {...register('startDate')} />
          </Field>
          <Field label="Release date" error={errors.endDate?.message}>
            <Input type="date" {...register('endDate')} />
          </Field>
        </div>

        <Field label="Progress (0–100)" error={errors.progress?.message}>
          <Input
            type="number"
            min={0}
            max={100}
            {...register('progress', { valueAsNumber: true })}
            placeholder="0"
          />
        </Field>

        <Field label="Description" error={errors.description?.message}>
          <textarea
            {...register('description')}
            rows={3}
            placeholder="What will this milestone deliver?"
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

import { forwardRef, useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, Loader2 } from 'lucide-react';
import type { BetaWave, Project } from '@productos/shared';
import { DEPLOYMENT_PHASES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useCreateWave, useProjectFeatures, useUpdateWave } from '../api/useBeta';
import { humanize } from '../lib/labels';

const PHASE_LABELS: Record<(typeof DEPLOYMENT_PHASES)[number], string> = {
  alpha: 'Alpha testers',
  beta: 'Beta testers',
  pilot: 'Pilot release',
  launch: 'Go-to-market · v1.0.0',
};

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  phase: z.enum(DEPLOYMENT_PHASES),
  notes: z.string().trim().max(2000).optional(),
});
type FormValues = z.infer<typeof schema>;

const BLANK: FormValues = { name: '', phase: 'beta', notes: '' };

interface WaveFormDialogProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  /** When provided, the dialog edits this wave instead of creating a new one. */
  wave?: BetaWave;
}

/**
 * Create / edit a beta wave: name, rollout phase, notes and the batch of features
 * under test. Nudges toward ~5 features per wave so feedback stays focused.
 */
export function WaveFormDialog({ open, onClose, project, wave }: WaveFormDialogProps) {
  const isEdit = Boolean(wave);
  const features = useProjectFeatures(project.id);
  const createWave = useCreateWave(project.id);
  const updateWave = useUpdateWave(project.id);
  const [featureIds, setFeatureIds] = useState<string[]>([]);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: BLANK });

  // Seed the form each time it opens — from the wave in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(wave ? { name: wave.name, phase: wave.phase, notes: wave.notes ?? '' } : BLANK);
    setFeatureIds(wave ? wave.featureIds : []);
  }, [open, wave, reset]);

  const toggleFeature = (id: string) =>
    setFeatureIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const pending = createWave.isPending || updateWave.isPending;

  const onSubmit = handleSubmit((values) => {
    const payload = {
      name: values.name,
      phase: values.phase,
      notes: values.notes || undefined,
      featureIds,
    };
    if (wave) {
      updateWave.mutate({ id: wave.id, patch: payload }, { onSuccess: onClose });
    } else {
      createWave.mutate(payload, { onSuccess: onClose });
    }
  });

  const featureList = features.data ?? [];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit wave' : 'New wave'}
      description={
        isEdit
          ? 'Update this wave’s details and features under test.'
          : 'Hand a small batch of features to a group of testers.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="wave-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create wave'}
          </Button>
        </>
      }
    >
      <form id="wave-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name" error={errors.name?.message}>
            <Input {...register('name')} placeholder="Wave 1 — core flows" autoFocus />
          </Field>
          <Field label="Phase">
            <Select {...register('phase')}>
              {DEPLOYMENT_PHASES.map((p) => (
                <option key={p} value={p}>
                  {PHASE_LABELS[p]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
            Features in this wave
          </span>
          {features.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : featureList.length === 0 ? (
            <p className="rounded border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
              No features yet — add some in the Features tab first.
            </p>
          ) : (
            <ul className="max-h-56 space-y-1 overflow-y-auto rounded border border-border p-2">
              {featureList.map((feature) => (
                <li key={feature.id}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded px-2 py-1.5 transition-colors hover:bg-accent">
                    <input
                      type="checkbox"
                      className="size-4 shrink-0 accent-[var(--primary)]"
                      checked={featureIds.includes(feature.id)}
                      onChange={() => toggleFeature(feature.id)}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm">{feature.title}</span>
                    <Badge variant="secondary">{humanize(feature.status)}</Badge>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {featureIds.length > 5 && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-500" aria-hidden />
              Keep waves to ~5 features so feedback stays focused
            </p>
          )}
        </div>

        <Field label="Notes" error={errors.notes?.message}>
          <textarea
            {...register('notes')}
            rows={3}
            placeholder="Who is in this wave, what to watch for…"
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

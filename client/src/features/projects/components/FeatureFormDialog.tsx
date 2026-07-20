import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { Feature } from '@productos/shared';
import { FEATURE_ENVIRONMENTS, FEATURE_STATUSES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateFeature, useUpdateFeature } from '../api/useFeatures';
import { humanize } from '../lib/labels';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(FEATURE_STATUSES),
  environment: z.enum(FEATURE_ENVIRONMENTS),
  isAi: z.boolean(),
  aiMonthlyCost: z.coerce.number().min(0, 'Must be 0 or more').max(1_000_000).optional(),
  bundle: z.string().trim().max(60).optional(),
  targetVersion: z.string().trim().max(30, '30 characters max').optional(),
});
type FormValues = z.input<typeof schema>;

/** Empty form (create mode). */
const BLANK: FormValues = {
  title: '',
  description: '',
  status: 'suggested',
  environment: 'none',
  isAi: false,
  aiMonthlyCost: 0,
  bundle: '',
  targetVersion: '',
};

const ENVIRONMENT_LABELS: Record<(typeof FEATURE_ENVIRONMENTS)[number], string> = {
  none: 'None',
  dev: 'DEV',
  uat: 'UAT',
  prod: 'PROD',
};

interface FeatureFormDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** When provided, the dialog edits this feature instead of creating a new one. */
  feature?: Feature;
}

/**
 * Create / edit a feature. Without `feature` it creates one (source `manual`);
 * with `feature` it patches that feature. Shares one form so the two flows never drift.
 */
export function FeatureFormDialog({ open, onClose, projectId, feature }: FeatureFormDialogProps) {
  const isEdit = Boolean(feature);
  const createFeature = useCreateFeature(projectId);
  const updateFeature = useUpdateFeature(projectId);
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

  // Seed the form each time it opens — from the feature in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      feature
        ? {
            title: feature.title,
            description: feature.description ?? '',
            status: feature.status,
            environment: feature.environment,
            isAi: feature.isAi,
            aiMonthlyCost: feature.aiMonthlyCost ?? 0,
            bundle: feature.bundle ?? '',
            targetVersion: feature.targetVersion ?? '',
          }
        : BLANK,
    );
  }, [open, feature, reset]);

  const pending = createFeature.isPending || updateFeature.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      title: parsed.title,
      description: parsed.description ?? '',
      status: parsed.status,
      environment: parsed.environment,
      isAi: parsed.isAi,
      aiMonthlyCost: parsed.isAi ? (parsed.aiMonthlyCost ?? 0) : 0,
      bundle: parsed.bundle ?? '',
      targetVersion: parsed.targetVersion ?? '',
    };
    if (feature) {
      updateFeature.mutate({ id: feature.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createFeature.mutate({ ...payload, source: 'manual' }, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit feature' : 'New feature'}
      description={
        isEdit ? 'Update this feature’s details.' : 'Add a feature to this project’s pipeline.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="feature-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add feature'}
          </Button>
        </>
      }
    >
      <form id="feature-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Realtime collaboration" autoFocus />
        </Field>

        <Field label="Description" error={errors.description?.message}>
          <textarea
            {...register('description')}
            rows={3}
            placeholder="What does this feature do?"
            className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Status">
            <Select {...register('status')}>
              {FEATURE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Environment">
            <Select {...register('environment')}>
              {FEATURE_ENVIRONMENTS.map((e) => (
                <option key={e} value={e}>
                  {ENVIRONMENT_LABELS[e]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 items-start gap-4">
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                {...register('isAi')}
                className="size-4 rounded border-input accent-[var(--primary)]"
              />
              AI-powered feature
            </label>
            {watch('isAi') ? (
              <Field label="Estimated monthly cost ($)" error={errors.aiMonthlyCost?.message}>
                <Input type="number" min={0} step={1} {...register('aiMonthlyCost')} placeholder="50" />
              </Field>
            ) : null}
          </div>
          <div className="space-y-4">
            <Field label="Bundle" error={errors.bundle?.message}>
              <Input {...register('bundle')} placeholder="e.g. Pro" />
            </Field>
            <Field label="Target version" error={errors.targetVersion?.message}>
              <Input {...register('targetVersion')} maxLength={30} placeholder="v1.0.0" />
            </Field>
          </div>
        </div>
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

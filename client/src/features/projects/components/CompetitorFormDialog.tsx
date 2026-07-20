import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { Competitor } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateCompetitor, useUpdateCompetitor } from '../api/useCompetitors';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  website: z.string().trim().max(500).optional(),
  pricing: z.string().trim().max(500).optional(),
  /** One feature per line in the textarea; parsed to string[]. */
  features: z.string().max(10_000).optional(),
  strengths: z.string().trim().max(2000).optional(),
  weaknesses: z.string().trim().max(2000).optional(),
  notes: z.string().trim().max(2000).optional(),
});
type FormValues = z.input<typeof schema>;

/** Empty form (create mode). */
const BLANK: FormValues = {
  name: '',
  website: '',
  pricing: '',
  features: '',
  strengths: '',
  weaknesses: '',
  notes: '',
};

/** "One feature per line" textarea → trimmed, deduped, capped string[]. */
function parseFeatures(raw?: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of (raw ?? '').split('\n')) {
    const title = line.trim().slice(0, 200);
    if (!title) continue;
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(title);
    if (out.length >= 50) break;
  }
  return out;
}

interface CompetitorFormDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** When provided, the dialog edits this competitor instead of creating a new one. */
  competitor?: Competitor;
}

/**
 * Create / edit a competitor: name, website, pricing summary, feature list
 * (one per line — feeds the comparison matrix), strengths/weaknesses/notes.
 */
export function CompetitorFormDialog({
  open,
  onClose,
  projectId,
  competitor,
}: CompetitorFormDialogProps) {
  const isEdit = Boolean(competitor);
  const createCompetitor = useCreateCompetitor(projectId);
  const updateCompetitor = useUpdateCompetitor(projectId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: BLANK,
  });

  // Seed the form each time it opens — from the competitor in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      competitor
        ? {
            name: competitor.name,
            website: competitor.website ?? '',
            pricing: competitor.pricing ?? '',
            features: competitor.features.join('\n'),
            strengths: competitor.strengths ?? '',
            weaknesses: competitor.weaknesses ?? '',
            notes: competitor.notes ?? '',
          }
        : BLANK,
    );
  }, [open, competitor, reset]);

  const pending = createCompetitor.isPending || updateCompetitor.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      name: parsed.name,
      website: parsed.website ?? '',
      pricing: parsed.pricing ?? '',
      features: parseFeatures(parsed.features),
      strengths: parsed.strengths ?? '',
      weaknesses: parsed.weaknesses ?? '',
      notes: parsed.notes ?? '',
    };
    if (competitor) {
      updateCompetitor.mutate({ id: competitor.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createCompetitor.mutate(payload, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit competitor' : 'Add competitor'}
      description={
        isEdit
          ? 'Update this competitor’s details.'
          : 'Track a competitor’s pricing and features for comparison.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="competitor-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add competitor'}
          </Button>
        </>
      }
    >
      <form id="competitor-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name" error={errors.name?.message}>
            <Input {...register('name')} placeholder="Acme Inc." autoFocus />
          </Field>
          <Field label="Website" error={errors.website?.message}>
            <Input {...register('website')} placeholder="https://acme.com" />
          </Field>
        </div>

        <Field label="Pricing" error={errors.pricing?.message}>
          <Input {...register('pricing')} placeholder="Free / Pro $12/mo / Team $49/mo" />
        </Field>

        <Field label="Features (one per line)" error={errors.features?.message}>
          <Textarea
            {...register('features')}
            rows={4}
            placeholder={'Realtime collaboration\nAI assistant\nMobile app'}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Strengths" error={errors.strengths?.message}>
            <Textarea {...register('strengths')} rows={3} placeholder="What they do well…" />
          </Field>
          <Field label="Weaknesses" error={errors.weaknesses?.message}>
            <Textarea {...register('weaknesses')} rows={3} placeholder="Where they fall short…" />
          </Field>
        </div>

        <Field label="Notes" error={errors.notes?.message}>
          <Textarea {...register('notes')} rows={2} placeholder="Anything else worth remembering…" />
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

const Textarea = forwardRef<HTMLTextAreaElement, ComponentProps<'textarea'>>((props, ref) => (
  <textarea
    ref={ref}
    className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
    {...props}
  />
));
Textarea.displayName = 'Textarea';

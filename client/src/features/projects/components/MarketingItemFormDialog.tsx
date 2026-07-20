import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { MarketingItem, MarketingKind } from '@productos/shared';
import { MARKETING_KINDS, MARKETING_STATUSES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateMarketingItem, useUpdateMarketingItem } from '../api/useMarketing';
import { humanize } from '../lib/labels';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  kind: z.enum(MARKETING_KINDS),
  partner: z.string().trim().max(200).optional(),
  status: z.enum(MARKETING_STATUSES),
  budget: z.coerce.number().int('Whole numbers only').min(0, 'Must be 0 or more').optional(),
  link: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(2000).optional(),
});
type FormValues = z.input<typeof schema>;

/** Empty form (create mode); `defaultKind` seeds the kind select. */
function blank(kind: MarketingKind): FormValues {
  return { title: '', kind, partner: '', status: 'idea', budget: 0, link: '', notes: '' };
}

interface MarketingItemFormDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** When provided, the dialog edits this item instead of creating a new one. */
  item?: MarketingItem;
  /** Kind preselected in create mode (e.g. `referral` from the growth-offers section). */
  defaultKind?: MarketingKind;
}

/**
 * Create / edit a marketing item — a campaign/collaboration (influencer, org,
 * content, ads, event) or a growth offer (referral, early-bird).
 */
export function MarketingItemFormDialog({
  open,
  onClose,
  projectId,
  item,
  defaultKind = 'influencer',
}: MarketingItemFormDialogProps) {
  const isEdit = Boolean(item);
  const createItem = useCreateMarketingItem(projectId);
  const updateItem = useUpdateMarketingItem(projectId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blank(defaultKind),
  });

  // Seed the form each time it opens — from the item in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      item
        ? {
            title: item.title,
            kind: item.kind,
            partner: item.partner ?? '',
            status: item.status,
            budget: item.budget ?? 0,
            link: item.link ?? '',
            notes: item.notes ?? '',
          }
        : blank(defaultKind),
    );
  }, [open, item, defaultKind, reset]);

  const pending = createItem.isPending || updateItem.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      title: parsed.title,
      kind: parsed.kind,
      partner: parsed.partner ?? '',
      status: parsed.status,
      budget: parsed.budget ?? 0,
      link: parsed.link ?? '',
      notes: parsed.notes ?? '',
    };
    if (item) {
      updateItem.mutate({ id: item.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createItem.mutate(payload, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit marketing item' : 'New marketing item'}
      description={
        isEdit
          ? 'Update this campaign or offer.'
          : 'Track a campaign, collaboration or growth offer.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="marketing-item-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add item'}
          </Button>
        </>
      }
    >
      <form id="marketing-item-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Launch video with @creator" autoFocus />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Kind">
            <Select {...register('kind')}>
              {MARKETING_KINDS.map((k) => (
                <option key={k} value={k}>
                  {humanize(k)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select {...register('status')}>
              {MARKETING_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Partner" error={errors.partner?.message}>
            <Input {...register('partner')} placeholder="@creator, Acme community…" />
          </Field>
          <Field label="Budget ($)" error={errors.budget?.message}>
            <Input type="number" min={0} step={1} {...register('budget')} placeholder="500" />
          </Field>
        </div>

        <Field label="Link" error={errors.link?.message}>
          <Input {...register('link')} placeholder="https://…" />
        </Field>

        <Field label="Notes" error={errors.notes?.message}>
          <textarea
            {...register('notes')}
            rows={3}
            placeholder="Terms, next steps, results…"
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

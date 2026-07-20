import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { FinanceEntry } from '@productos/shared';
import { FINANCE_KINDS } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateFinanceEntry, useUpdateFinanceEntry } from '../api/useFinance';
import { humanize } from '../lib/labels';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const schema = z.object({
  month: z.string().regex(MONTH_PATTERN, 'Pick a month'),
  kind: z.enum(FINANCE_KINDS),
  amount: z.coerce
    .number({ invalid_type_error: 'Amount is required' })
    .int('Whole numbers only')
    .min(0, 'Must be 0 or more'),
  category: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
});
type FormValues = z.input<typeof schema>;

/** The current calendar month as "YYYY-MM" (local time, matching the month input). */
function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

/** Empty form (create mode): current month, investment, blank amount. */
function blank(): FormValues {
  return { month: currentMonth(), kind: 'investment', amount: '' as unknown as number, category: '', description: '' };
}

interface FinanceEntryDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** When provided, the dialog edits this entry instead of creating a new one. */
  entry?: FinanceEntry;
}

/** Create / edit a monthly finance entry — an investment, revenue, or expense. */
export function FinanceEntryDialog({ open, onClose, projectId, entry }: FinanceEntryDialogProps) {
  const isEdit = Boolean(entry);
  const createEntry = useCreateFinanceEntry(projectId);
  const updateEntry = useUpdateFinanceEntry(projectId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blank(),
  });

  // Seed the form each time it opens — from the entry in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      entry
        ? {
            month: entry.month,
            kind: entry.kind,
            amount: entry.amount,
            category: entry.category ?? '',
            description: entry.description ?? '',
          }
        : blank(),
    );
  }, [open, entry, reset]);

  const pending = createEntry.isPending || updateEntry.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      month: parsed.month,
      kind: parsed.kind,
      amount: parsed.amount,
      category: parsed.category ?? '',
      description: parsed.description ?? '',
    };
    if (entry) {
      updateEntry.mutate({ id: entry.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createEntry.mutate(payload, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit finance entry' : 'New finance entry'}
      description={
        isEdit
          ? 'Update this monthly investment, revenue or expense.'
          : 'Log an investment, revenue or expense for a month.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="finance-entry-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add entry'}
          </Button>
        </>
      }
    >
      <form id="finance-entry-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Month" error={errors.month?.message}>
            <Input type="month" {...register('month')} autoFocus />
          </Field>
          <Field label="Kind">
            <Select {...register('kind')}>
              {FINANCE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {humanize(k)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Amount ($)" error={errors.amount?.message}>
            <Input type="number" min={0} step={1} {...register('amount')} placeholder="1000" />
          </Field>
          <Field label="Category" error={errors.category?.message}>
            <Input {...register('category')} placeholder="Subscriptions, Hosting, Angel round…" />
          </Field>
        </div>

        <Field label="Description" error={errors.description?.message}>
          <textarea
            {...register('description')}
            rows={3}
            placeholder="What was this for?"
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

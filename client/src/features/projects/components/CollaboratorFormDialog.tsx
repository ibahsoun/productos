import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { Collaborator } from '@productos/shared';
import { COLLABORATOR_ROLES, COMPENSATION_TYPES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateCollaborator, useUpdateCollaborator } from '../api/useCollaborators';
import { humanize } from '../lib/labels';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Enter a valid email').max(254),
  role: z.enum(COLLABORATOR_ROLES),
  compensation: z.enum(COMPENSATION_TYPES),
  equityPercent: z.coerce.number().min(0.01, 'At least 0.01%').max(100).optional(),
  stipendAmount: z.coerce.number().int().min(0).max(1_000_000).optional(),
  notes: z.string().trim().max(1000).optional(),
});
type FormValues = z.input<typeof schema>;

const BLANK: FormValues = {
  name: '',
  email: '',
  role: 'dev',
  compensation: 'equity',
  equityPercent: undefined,
  stipendAmount: undefined,
  notes: '',
};

const ROLE_LABELS: Record<(typeof COLLABORATOR_ROLES)[number], string> = {
  dev: 'Developer',
  pm: 'Product manager',
  qa: 'QA',
  marketing: 'Marketing',
  beta_tester: 'Beta tester',
};

interface CollaboratorFormDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** When provided, the dialog edits this collaborator instead of inviting a new one. */
  collaborator?: Collaborator;
}

/**
 * Invite / edit a collaborator: role (dev/PM/QA/marketing/beta-tester) and how they're
 * compensated — equity shares, contract, stipend, or volunteer.
 */
export function CollaboratorFormDialog({
  open,
  onClose,
  projectId,
  collaborator,
}: CollaboratorFormDialogProps) {
  const isEdit = Boolean(collaborator);
  const createCollaborator = useCreateCollaborator(projectId);
  const updateCollaborator = useUpdateCollaborator(projectId);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: BLANK });

  useEffect(() => {
    if (!open) return;
    reset(
      collaborator
        ? {
            name: collaborator.name,
            email: collaborator.email,
            role: collaborator.role,
            compensation: collaborator.compensation,
            equityPercent: collaborator.equityPercent,
            stipendAmount: collaborator.stipendAmount,
            notes: collaborator.notes ?? '',
          }
        : BLANK,
    );
  }, [open, collaborator, reset]);

  const compensation = watch('compensation');
  const pending = createCollaborator.isPending || updateCollaborator.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      name: parsed.name,
      email: parsed.email,
      role: parsed.role,
      compensation: parsed.compensation,
      equityPercent: parsed.compensation === 'equity' ? parsed.equityPercent : undefined,
      stipendAmount:
        parsed.compensation === 'contract' || parsed.compensation === 'stipend'
          ? parsed.stipendAmount
          : undefined,
      notes: parsed.notes || undefined,
    };
    if (collaborator) {
      updateCollaborator.mutate({ id: collaborator.id, patch: payload }, { onSuccess: onClose });
    } else {
      createCollaborator.mutate(payload, { onSuccess: onClose });
    }
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit collaborator' : 'Invite collaborator'}
      description={
        isEdit
          ? 'Update this collaborator’s role or terms.'
          : 'Add someone to your product team — then share their invite link.'
      }
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="collaborator-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Create invite'}
          </Button>
        </>
      }
    >
      <form id="collaborator-form" onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Name" error={errors.name?.message}>
            <Input {...register('name')} placeholder="Dana Khoury" autoFocus />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input type="email" {...register('email')} placeholder="dana@example.com" />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Role">
            <Select {...register('role')}>
              {COLLABORATOR_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Compensation">
            <Select {...register('compensation')}>
              {COMPENSATION_TYPES.map((c) => (
                <option key={c} value={c}>
                  {humanize(c)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {compensation === 'equity' && (
          <Field label="Equity %" error={errors.equityPercent?.message}>
            <Input
              type="number"
              step="0.01"
              min={0.01}
              max={100}
              {...register('equityPercent')}
              placeholder="2.5"
            />
          </Field>
        )}
        {(compensation === 'contract' || compensation === 'stipend') && (
          <Field label="Monthly amount ($)" error={errors.stipendAmount?.message}>
            <Input
              type="number"
              min={0}
              step={1}
              {...register('stipendAmount')}
              placeholder={compensation === 'contract' ? '3000' : '500'}
            />
          </Field>
        )}

        <Field label="Notes" error={errors.notes?.message}>
          <textarea
            {...register('notes')}
            rows={2}
            placeholder="Scope, expectations, vesting…"
            className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
          />
        </Field>
      </form>
    </Dialog>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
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

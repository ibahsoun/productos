import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { MeetingAudience, MeetingNote } from '@productos/shared';
import { MEETING_AUDIENCES } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateMeetingNote, useUpdateMeetingNote } from '../api/useMeetings';

export const MEETING_AUDIENCE_LABELS: Record<MeetingAudience, string> = {
  cofounders: 'Co-founders',
  marketing: 'Marketing',
  dev_team: 'Dev team',
  investors: 'Investors',
  customers: 'Customers',
  other: 'Other',
};

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  audience: z.enum(MEETING_AUDIENCES),
  /** yyyy-mm-dd from the date input. */
  date: z.string().min(1, 'Date is required'),
  /** Comma-separated names; parsed to string[]. */
  attendees: z.string().max(10_000).optional(),
  content: z.string().max(20_000).optional(),
});
type FormValues = z.input<typeof schema>;

/** Today as yyyy-mm-dd for the date input's default. */
function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Empty form (create mode). */
function blank(): FormValues {
  return { title: '', audience: 'other', date: today(), attendees: '', content: '' };
}

/** Comma-separated input → trimmed, capped string[]. */
function parseAttendees(raw?: string): string[] {
  return (raw ?? '')
    .split(',')
    .map((name) => name.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 50);
}

interface MeetingNoteDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** When provided, the dialog edits this note instead of creating a new one. */
  note?: MeetingNote;
}

/**
 * Create / edit a meeting note: title, audience, date, attendees and a
 * markdown body rendered in the meetings list.
 */
export function MeetingNoteDialog({ open, onClose, projectId, note }: MeetingNoteDialogProps) {
  const isEdit = Boolean(note);
  const createNote = useCreateMeetingNote(projectId);
  const updateNote = useUpdateMeetingNote(projectId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blank(),
  });

  // Seed the form each time it opens — from the note in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      note
        ? {
            title: note.title,
            audience: note.audience,
            date: note.date.slice(0, 10),
            attendees: note.attendees.join(', '),
            content: note.content,
          }
        : blank(),
    );
  }, [open, note, reset]);

  const pending = createNote.isPending || updateNote.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      title: parsed.title,
      audience: parsed.audience,
      date: new Date(`${parsed.date}T00:00:00`).toISOString(),
      attendees: parseAttendees(parsed.attendees),
      content: parsed.content ?? '',
    };
    if (note) {
      updateNote.mutate({ id: note.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createNote.mutate(payload, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit meeting note' : 'New meeting note'}
      description={
        isEdit
          ? 'Update this meeting’s notes.'
          : 'Capture who you met, when, and what was discussed.'
      }
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="meeting-note-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add note'}
          </Button>
        </>
      }
    >
      <form id="meeting-note-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Weekly sync — pricing decisions" autoFocus />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Audience">
            <Select {...register('audience')}>
              {MEETING_AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {MEETING_AUDIENCE_LABELS[a]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date" error={errors.date?.message}>
            <Input type="date" {...register('date')} />
          </Field>
        </div>

        <Field label="Attendees (comma-separated)" error={errors.attendees?.message}>
          <Input {...register('attendees')} placeholder="Sara, Omar, Lina" />
        </Field>

        <Field label="Notes (Markdown supported)" error={errors.content?.message}>
          <textarea
            {...register('content')}
            rows={8}
            placeholder={'## Decisions\n- …\n\n## Action items\n- …'}
            className="flex w-full rounded border border-input bg-transparent px-3 py-2 font-mono text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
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

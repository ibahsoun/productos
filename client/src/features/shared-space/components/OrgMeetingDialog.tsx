import { forwardRef, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { MeetingAudience, MeetingNote, MeetingTopic } from '@productos/shared';
import { MEETING_AUDIENCES, MEETING_TOPICS } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateOrgMeeting, useUpdateOrgMeeting } from '../api/useOrgMeetings';

export const MEETING_TOPIC_LABELS: Record<MeetingTopic, string> = {
  vision: 'Vision',
  finance: 'Finance',
  marketing: 'Marketing',
  product: 'Product',
  operations: 'Operations',
  other: 'Other',
};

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
  topic: z.enum(MEETING_TOPICS),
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
  return { title: '', topic: 'other', audience: 'other', date: today(), attendees: '', content: '' };
}

/** Comma-separated input → trimmed, capped string[]. */
function parseAttendees(raw?: string): string[] {
  return (raw ?? '')
    .split(',')
    .map((name) => name.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 50);
}

interface OrgMeetingDialogProps {
  open: boolean;
  onClose: () => void;
  /** When provided, the dialog edits this meeting instead of creating a new one. */
  meeting?: MeetingNote;
}

/**
 * Create / edit an organization-level general meeting: title, topic (vision,
 * finance, …), audience, date, attendees and a markdown body.
 */
export function OrgMeetingDialog({ open, onClose, meeting }: OrgMeetingDialogProps) {
  const isEdit = Boolean(meeting);
  const createMeeting = useCreateOrgMeeting();
  const updateMeeting = useUpdateOrgMeeting();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blank(),
  });

  // Seed the form each time it opens — from the meeting in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      meeting
        ? {
            title: meeting.title,
            topic: meeting.topic,
            audience: meeting.audience,
            date: meeting.date.slice(0, 10),
            attendees: meeting.attendees.join(', '),
            content: meeting.content,
          }
        : blank(),
    );
  }, [open, meeting, reset]);

  const pending = createMeeting.isPending || updateMeeting.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      title: parsed.title,
      topic: parsed.topic,
      audience: parsed.audience,
      date: new Date(`${parsed.date}T00:00:00`).toISOString(),
      attendees: parseAttendees(parsed.attendees),
      content: parsed.content ?? '',
    };
    if (meeting) {
      updateMeeting.mutate({ id: meeting.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createMeeting.mutate(payload, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit meeting' : 'New meeting'}
      description={
        isEdit
          ? 'Update this meeting’s notes.'
          : 'Capture an organization-wide meeting — vision, finance, marketing and more.'
      }
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="org-meeting-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add meeting'}
          </Button>
        </>
      }
    >
      <form id="org-meeting-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Quarterly vision review" autoFocus />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Topic">
            <Select {...register('topic')}>
              {MEETING_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {MEETING_TOPIC_LABELS[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Audience">
            <Select {...register('audience')}>
              {MEETING_AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {MEETING_AUDIENCE_LABELS[a]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" error={errors.date?.message}>
            <Input type="date" {...register('date')} />
          </Field>
          <Field label="Attendees (comma-separated)" error={errors.attendees?.message}>
            <Input {...register('attendees')} placeholder="Sara, Omar, Lina" />
          </Field>
        </div>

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

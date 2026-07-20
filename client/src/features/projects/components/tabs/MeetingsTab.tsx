import { useMemo, useState } from 'react';
import { ChevronDown, NotebookPen, Pencil, Plus, Trash2, Users } from 'lucide-react';
import type { MeetingNote, Project } from '@productos/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { Markdown } from '@/components/Markdown';
import { Widget } from '@/components/Widget';
import { useDeleteMeetingNote, useMeetings } from '../../api/useMeetings';
import { MeetingNoteDialog, MEETING_AUDIENCE_LABELS } from '../MeetingNoteDialog';

/** "Tuesday, 8 July 2026" — group header for one meeting day. */
function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * The meeting-notes space: notes grouped by day (newest first), each expandable
 * to its markdown body, with audience and attendees at a glance.
 */
export function MeetingsTab({ project }: { project: Project }) {
  const meetings = useMeetings(project.id);
  const deleteNote = useDeleteMeetingNote(project.id);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingNote | undefined>();
  const [deleting, setDeleting] = useState<MeetingNote | undefined>();

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const notes = meetings.data ?? [];

  /** Server returns date desc; bucket consecutive notes by calendar day. */
  const groups = useMemo(() => {
    const byDay = new Map<string, MeetingNote[]>();
    for (const note of notes) {
      const day = note.date.slice(0, 10);
      const bucket = byDay.get(day);
      if (bucket) bucket.push(note);
      else byDay.set(day, [note]);
    }
    return Array.from(byDay.entries()).sort(([a], [b]) => b.localeCompare(a));
  }, [notes]);

  return (
    <>
      <Widget
        title="Meeting notes"
        icon={NotebookPen}
        error={meetings.isError}
        onRetry={() => meetings.refetch()}
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus /> New meeting note
          </Button>
        }
      >
        {meetings.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : notes.length === 0 ? (
          <EmptyState
            icon={NotebookPen}
            title="No meeting notes yet"
            description="Keep notes from syncs with co-founders, marketing, devs, investors or customers — markdown supported."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus /> New meeting note
              </Button>
            }
          />
        ) : (
          <div className="space-y-5">
            {groups.map(([day, dayNotes]) => (
              <section key={day}>
                <h3 className="mb-2 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
                  {formatDay(dayNotes[0].date)}
                </h3>
                <ul className="space-y-2">
                  {dayNotes.map((note) => (
                    <MeetingNoteRow
                      key={note.id}
                      note={note}
                      onEdit={() => {
                        setEditing(note);
                        setFormOpen(true);
                      }}
                      onDelete={() => setDeleting(note)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Widget>

      <MeetingNoteDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        projectId={project.id}
        note={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) deleteNote.mutate(deleting.id);
          setDeleting(undefined);
        }}
        title="Delete meeting note?"
        description={deleting ? `“${deleting.title}” will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}

/** Collapsed row (title, audience, attendees) that expands to the markdown body. */
function MeetingNoteRow({
  note,
  onEdit,
  onDelete,
}: {
  note: MeetingNote;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const contentId = `meeting-content-${note.id}`;

  return (
    <li className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={contentId}
          aria-label={expanded ? `Collapse “${note.title}”` : `Expand “${note.title}”`}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-4"
        >
          <ChevronDown
            className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'}
          />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{note.title}</p>
          {note.attendees.length > 0 && (
            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
              <Users className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{note.attendees.join(', ')}</span>
            </p>
          )}
        </div>
        <Badge variant="secondary">{MEETING_AUDIENCE_LABELS[note.audience]}</Badge>
        <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
          {new Date(note.date).toLocaleDateString()}
        </span>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            aria-label={`Edit “${note.title}”`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-destructive"
            aria-label={`Delete “${note.title}”`}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      {expanded && (
        <div id={contentId} className="border-t border-border px-4 py-3">
          {note.content ? (
            <Markdown content={note.content} />
          ) : (
            <p className="text-xs text-muted-foreground">No notes were written for this meeting.</p>
          )}
        </div>
      )}
    </li>
  );
}

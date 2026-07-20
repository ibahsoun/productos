import { useMemo, useState } from 'react';
import {
  ChevronDown,
  FileText,
  NotebookPen,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import type { Document, MeetingNote, MeetingTopic } from '@productos/shared';
import { MEETING_TOPICS } from '@productos/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Sheet } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/EmptyState';
import { Markdown } from '@/components/Markdown';
import { Widget } from '@/components/Widget';
import { cn } from '@/lib/utils';
import { useDeleteOrgMeeting, useOrgMeetings } from './api/useOrgMeetings';
import { useDeleteSharedDocument, useSharedDocuments } from './api/useSharedDocuments';
import {
  MEETING_AUDIENCE_LABELS,
  MEETING_TOPIC_LABELS,
  OrgMeetingDialog,
} from './components/OrgMeetingDialog';
import { SharedDocumentDialog } from './components/SharedDocumentDialog';

/** The organization's cross-project home: general meetings + shared documents. */
export function SharedSpacePage() {
  const [tab, setTab] = useState('meetings');

  return (
    <div className="mx-auto max-w-7xl animate-section space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Shared Space</h1>
        <p className="mt-1 text-muted-foreground">
          Your organization’s cross-project home — general meetings and shared docs.
        </p>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="meetings">Meetings</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>
        <TabsContent value="meetings">
          <MeetingsSection />
        </TabsContent>
        <TabsContent value="documents">
          <DocumentsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------- Meetings -------------------------------- */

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
 * Org-level general meetings: a topic filter row, then notes grouped by day
 * (newest first), each expandable to its markdown body.
 */
function MeetingsSection() {
  const meetings = useOrgMeetings();
  const deleteMeeting = useDeleteOrgMeeting();

  const [topic, setTopic] = useState<'all' | MeetingTopic>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MeetingNote | undefined>();
  const [deleting, setDeleting] = useState<MeetingNote | undefined>();

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const all = meetings.data ?? [];
  const notes = useMemo(
    () => (topic === 'all' ? all : all.filter((m) => m.topic === topic)),
    [all, topic],
  );

  /** Server returns date desc; bucket notes by calendar day. */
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
        title="General meetings"
        icon={NotebookPen}
        error={meetings.isError}
        onRetry={() => meetings.refetch()}
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus /> New meeting
          </Button>
        }
      >
        <div className="space-y-4">
          <div role="group" aria-label="Filter by topic" className="flex flex-wrap items-center gap-1.5">
            <TopicChip active={topic === 'all'} onClick={() => setTopic('all')}>
              All topics
            </TopicChip>
            {MEETING_TOPICS.map((t) => (
              <TopicChip key={t} active={topic === t} onClick={() => setTopic(t)}>
                {MEETING_TOPIC_LABELS[t]}
              </TopicChip>
            ))}
          </div>

          {meetings.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : all.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title="No meetings yet"
              description="Keep notes from organization-wide syncs about vision, finance, marketing and more — markdown supported."
              action={
                <Button size="sm" onClick={openCreate}>
                  <Plus /> New meeting
                </Button>
              }
            />
          ) : notes.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title="No meetings for this topic"
              description="Try another topic, or clear the filter to see everything."
              action={
                <Button variant="secondary" size="sm" onClick={() => setTopic('all')}>
                  Show all topics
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
                      <OrgMeetingRow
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
        </div>
      </Widget>

      <OrgMeetingDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        meeting={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) deleteMeeting.mutate(deleting.id);
          setDeleting(undefined);
        }}
        title="Delete meeting?"
        description={deleting ? `“${deleting.title}” will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}

/** Pill toggle used by the topic filter row. */
function TopicChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-2.5 py-1 font-label text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        active
          ? 'border-transparent bg-primary text-primary-foreground'
          : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

/** Collapsed row (title, topic, audience, attendees) that expands to the markdown body. */
function OrgMeetingRow({
  note,
  onEdit,
  onDelete,
}: {
  note: MeetingNote;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const contentId = `org-meeting-content-${note.id}`;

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
        <Badge variant="outline">{MEETING_TOPIC_LABELS[note.topic]}</Badge>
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

/* ------------------------------- Documents ------------------------------- */

/** Shared docs as a card grid; a card opens the full markdown in a sheet. */
function DocumentsSection() {
  const documents = useSharedDocuments();
  const deleteDocument = useDeleteSharedDocument();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Document | undefined>();
  const [deleting, setDeleting] = useState<Document | undefined>();
  const [viewingId, setViewingId] = useState<string | undefined>();

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const docs = documents.data ?? [];
  // Resolve from the list so the sheet stays fresh after an edit.
  const viewing = docs.find((d) => d.id === viewingId);

  return (
    <>
      <Widget
        title="Shared documents"
        icon={FileText}
        error={documents.isError}
        onRetry={() => documents.refetch()}
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus /> New document
          </Button>
        }
      >
        {documents.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-36 w-full" />
            ))}
          </div>
        ) : docs.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No shared documents yet"
            description="Write playbooks, guidelines and notes the whole organization can read — markdown supported."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus /> New document
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {docs.map((doc) => (
              <SharedDocumentCard
                key={doc.id}
                doc={doc}
                onOpen={() => setViewingId(doc.id)}
                onEdit={() => {
                  setEditing(doc);
                  setFormOpen(true);
                }}
                onDelete={() => setDeleting(doc)}
              />
            ))}
          </div>
        )}
      </Widget>

      <Sheet
        open={Boolean(viewing)}
        onClose={() => setViewingId(undefined)}
        title={viewing?.title ?? 'Document'}
        description={viewing ? `Updated ${new Date(viewing.updatedAt).toLocaleDateString()}` : undefined}
        className="max-w-xl"
        footer={
          viewing ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setViewingId(undefined);
                  setEditing(viewing);
                  setFormOpen(true);
                }}
              >
                <Pencil /> Edit
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => {
                  setViewingId(undefined);
                  setDeleting(viewing);
                }}
              >
                <Trash2 /> Delete
              </Button>
            </>
          ) : undefined
        }
      >
        {viewing && (
          <>
            {viewing.tags.length > 0 && (
              <div className="mb-4 flex flex-wrap gap-1.5">
                {viewing.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            {viewing.content ? (
              <Markdown content={viewing.content} />
            ) : (
              <p className="text-sm text-muted-foreground">
                {viewing.excerpt || 'This document has no content yet.'}
              </p>
            )}
          </>
        )}
      </Sheet>

      <SharedDocumentDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        document={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) {
            deleteDocument.mutate(deleting.id);
            if (viewingId === deleting.id) setViewingId(undefined);
          }
          setDeleting(undefined);
        }}
        title="Delete document?"
        description={deleting ? `“${deleting.title}” will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}

/** Card: title (opens the reading sheet), excerpt, tags and updated date. */
function SharedDocumentCard({
  doc,
  onOpen,
  onEdit,
  onDelete,
}: {
  doc: Document;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4 transition-colors hover:border-ring/40">
      <div className="flex items-start gap-1">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Read “${doc.title}”`}
          className="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="line-clamp-2 text-sm font-medium">{doc.title}</span>
        </button>
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:text-foreground"
            aria-label={`Edit “${doc.title}”`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:text-destructive"
            aria-label={`Delete “${doc.title}”`}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {doc.excerpt && <p className="line-clamp-2 text-xs text-muted-foreground">{doc.excerpt}</p>}

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        {doc.tags.map((tag) => (
          <Badge key={tag} variant="outline">
            {tag}
          </Badge>
        ))}
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">
          {new Date(doc.updatedAt).toLocaleDateString()}
        </span>
      </div>
    </article>
  );
}

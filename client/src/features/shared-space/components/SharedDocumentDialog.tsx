import { useEffect, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import type { Document } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateSharedDocument, useUpdateSharedDocument } from '../api/useSharedDocuments';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  /** Comma-separated tags; parsed to string[]. */
  tags: z.string().max(2_000).optional(),
  content: z.string().max(50_000).optional(),
});
type FormValues = z.input<typeof schema>;

/** Empty form (create mode). */
function blank(): FormValues {
  return { title: '', tags: '', content: '' };
}

/** Comma-separated input → trimmed, deduped, capped string[]. */
function parseTags(raw?: string): string[] {
  const tags = (raw ?? '')
    .split(',')
    .map((tag) => tag.trim().slice(0, 40))
    .filter(Boolean);
  return Array.from(new Set(tags)).slice(0, 20);
}

interface SharedDocumentDialogProps {
  open: boolean;
  onClose: () => void;
  /** When provided, the dialog edits this document instead of creating a new one. */
  document?: Document;
}

/**
 * Create / edit a shared document: title, tags and a markdown body rendered
 * in the shared space documents tab.
 */
export function SharedDocumentDialog({ open, onClose, document }: SharedDocumentDialogProps) {
  const isEdit = Boolean(document);
  const createDocument = useCreateSharedDocument();
  const updateDocument = useUpdateSharedDocument();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: blank(),
  });

  // Seed the form each time it opens — from the document in edit mode, blank otherwise.
  useEffect(() => {
    if (!open) return;
    reset(
      document
        ? {
            title: document.title,
            tags: document.tags.join(', '),
            content: document.content ?? '',
          }
        : blank(),
    );
  }, [open, document, reset]);

  const pending = createDocument.isPending || updateDocument.isPending;

  const onSubmit = handleSubmit((values) => {
    const parsed = schema.parse(values);
    const payload = {
      title: parsed.title,
      tags: parseTags(parsed.tags),
      content: parsed.content ?? '',
    };
    if (document) {
      updateDocument.mutate({ id: document.id, patch: payload }, { onSuccess: onClose });
      return;
    }
    createDocument.mutate(payload, { onSuccess: onClose });
  });

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit document' : 'New document'}
      description={
        isEdit
          ? 'Update this shared document.'
          : 'Write a document everyone in the organization can read.'
      }
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="shared-document-form" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {pending ? 'Saving…' : isEdit ? 'Save changes' : 'Add document'}
          </Button>
        </>
      }
    >
      <form id="shared-document-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="Title" error={errors.title?.message}>
          <Input {...register('title')} placeholder="Brand guidelines" autoFocus />
        </Field>

        <Field label="Tags (comma-separated)" error={errors.tags?.message}>
          <Input {...register('tags')} placeholder="branding, marketing, onboarding" />
        </Field>

        <Field label="Content (Markdown supported)" error={errors.content?.message}>
          <textarea
            {...register('content')}
            rows={10}
            placeholder={'# Overview\n\nWrite the document here — headings, lists and code blocks all work.'}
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

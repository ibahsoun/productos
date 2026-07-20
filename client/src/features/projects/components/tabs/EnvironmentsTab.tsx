import { useState, type FormEvent, type ReactNode } from 'react';
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Link as LinkIcon,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { EnvironmentKind, Project, ProjectEnvironment } from '@productos/shared';
import { ENVIRONMENT_KINDS } from '@productos/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ErrorState';
import { useToast } from '@/components/ui/toast';
import {
  ENVIRONMENT_KIND_LABELS,
  useDeleteEnvironment,
  useEnvironments,
  useUpsertEnvironment,
} from '../../api/useEnvironments';

const KIND_DESCRIPTIONS: Record<EnvironmentKind, string> = {
  testing: 'Shareable testing link for quick demos and reviews.',
  dev: 'Development build — latest work, expect rough edges.',
  uat: 'User acceptance testing — release candidates for sign-off.',
  prod: 'Production — what real users see.',
};

/** One card per environment kind (Testing → DEV → UAT → PROD): link, credentials, notes. */
export function EnvironmentsTab({ project }: { project: Project }) {
  const environments = useEnvironments(project.id);
  const [editing, setEditing] = useState<EnvironmentKind | null>(null);
  const [removing, setRemoving] = useState<EnvironmentKind | null>(null);
  const deleteEnvironment = useDeleteEnvironment(project.id);

  if (environments.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-48 w-full" />
        ))}
      </div>
    );
  }

  if (environments.isError) {
    return (
      <ErrorState
        title="Couldn’t load environments"
        onRetry={() => environments.refetch()}
      />
    );
  }

  const byKind = new Map((environments.data ?? []).map((env) => [env.kind, env]));
  const editingEnv = editing ? byKind.get(editing) : undefined;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {ENVIRONMENT_KINDS.map((kind) => (
          <EnvironmentCard
            key={kind}
            kind={kind}
            environment={byKind.get(kind)}
            onEdit={() => setEditing(kind)}
            onRemove={() => setRemoving(kind)}
          />
        ))}
      </div>

      {editing && (
        <EnvironmentDialog
          kind={editing}
          environment={editingEnv}
          projectId={project.id}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) deleteEnvironment.mutate(removing);
          setRemoving(null);
        }}
        title="Remove environment?"
        description={
          removing
            ? `The ${ENVIRONMENT_KIND_LABELS[removing]} link and its credentials will be removed.`
            : undefined
        }
        confirmLabel="Remove"
        destructive
      />
    </>
  );
}

function EnvironmentCard({
  kind,
  environment,
  onEdit,
  onRemove,
}: {
  kind: EnvironmentKind;
  environment?: ProjectEnvironment;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const label = ENVIRONMENT_KIND_LABELS[kind];

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 p-5 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Globe className="size-4 text-muted-foreground" />
          {label}
          <Badge variant={environment ? 'secondary' : 'outline'}>{kind}</Badge>
        </CardTitle>
        {environment && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-label={`Edit ${label} environment`}
              onClick={onEdit}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${label} environment`}
              onClick={onRemove}
            >
              <Trash2 />
            </Button>
          </div>
        )}
      </CardHeader>
      <CardContent className="flex-1 p-5 pt-0">
        {environment ? (
          <div className="space-y-3">
            <a
              href={environment.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-primary hover:underline"
            >
              <ExternalLink className="size-3.5 shrink-0" />
              <span className="truncate">{environment.url}</span>
            </a>
            {(environment.username || environment.password) && (
              <dl className="space-y-2">
                {environment.username && (
                  <CredentialRow label="Username" value={environment.username} />
                )}
                {environment.password && (
                  <CredentialRow label="Password" value={environment.password} secret />
                )}
              </dl>
            )}
            {environment.notes && (
              <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                {environment.notes}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border px-4 py-8 text-center">
            <LinkIcon className="size-5 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">{KIND_DESCRIPTIONS[kind]}</p>
            <Button variant="secondary" size="sm" className="mt-1" onClick={onEdit}>
              <Plus /> Add link
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Label + value row with copy-to-clipboard; secrets get a show/hide eye toggle. */
function CredentialRow({
  label,
  value,
  secret = false,
}: {
  label: string;
  value: string;
  secret?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const toast = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success('Copied', label);
    } catch {
      toast.error('Couldn’t copy', 'Clipboard access was denied.');
    }
  };

  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="w-20 shrink-0 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
        {label}
      </dt>
      <dd className="flex min-w-0 flex-1 items-center justify-end gap-1">
        <span className="truncate font-mono text-xs text-foreground">
          {secret && !visible ? '••••••••' : value}
        </span>
        {secret && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7 shrink-0 text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 text-muted-foreground hover:text-foreground [&_svg]:size-3.5"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={copy}
        >
          <Copy />
        </Button>
      </dd>
    </div>
  );
}

/** Upsert dialog for one environment kind: url required, credentials/notes optional. */
function EnvironmentDialog({
  kind,
  environment,
  projectId,
  onClose,
}: {
  kind: EnvironmentKind;
  environment?: ProjectEnvironment;
  projectId: string;
  onClose: () => void;
}) {
  const upsert = useUpsertEnvironment(projectId);
  const [url, setUrl] = useState(environment?.url ?? '');
  const [username, setUsername] = useState(environment?.username ?? '');
  const [password, setPassword] = useState(environment?.password ?? '');
  const [notes, setNotes] = useState(environment?.notes ?? '');
  const [urlError, setUrlError] = useState<string | undefined>();
  const label = ENVIRONMENT_KIND_LABELS[kind];

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setUrlError('URL is required');
      return;
    }
    upsert.mutate(
      {
        kind,
        url: trimmedUrl,
        username: username.trim() || undefined,
        password: password || undefined,
        notes: notes.trim() || undefined,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${environment ? 'Edit' : 'Add'} ${label} environment`}
      description={KIND_DESCRIPTIONS[kind]}
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="environment-form" size="sm" disabled={upsert.isPending}>
            {upsert.isPending ? 'Saving…' : 'Save environment'}
          </Button>
        </>
      }
    >
      <form id="environment-form" onSubmit={onSubmit} className="space-y-4">
        <Field label="URL" error={urlError}>
          <Input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (urlError) setUrlError(undefined);
            }}
            placeholder="https://staging.example.com"
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Username">
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="demo@example.com"
              autoComplete="off"
            />
          </Field>
          <Field label="Password">
            <Input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="off"
            />
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything testers should know about this environment…"
            rows={3}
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

import { useState, type FormEvent } from 'react';
import { AlertCircle, Github, RefreshCw, Unlink } from 'lucide-react';
import type { Project } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Widget } from '@/components/Widget';
import {
  useGithubStatus,
  useLinkGithub,
  useSyncGithub,
  useUnlinkGithub,
  type GithubIntegrationView,
} from '../../api/useGithub';

/**
 * Link a GitHub repo whose requirements markdown file (business-requirements.md by
 * default) is translated into tasks — on demand via "Sync now" and automatically in
 * the background whenever the file changes.
 */
export function GithubTab({ project }: { project: Project }) {
  const status = useGithubStatus(project.id);

  return (
    <Widget
      title="GitHub"
      icon={Github}
      error={status.isError}
      onRetry={() => status.refetch()}
    >
      {status.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      ) : status.data?.linked && status.data.integration ? (
        <LinkedView projectId={project.id} integration={status.data.integration} />
      ) : (
        <LinkForm projectId={project.id} />
      )}
    </Widget>
  );
}

function LinkForm({ projectId }: { projectId: string }) {
  const link = useLinkGithub(projectId);
  const [repoOwner, setRepoOwner] = useState('');
  const [repoName, setRepoName] = useState('');
  const [branch, setBranch] = useState('');
  const [filePath, setFilePath] = useState('business-requirements.md');
  const [token, setToken] = useState('');

  const canSubmit = repoOwner.trim() && repoName.trim() && filePath.trim() && !link.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    link.mutate({
      repoOwner: repoOwner.trim(),
      repoName: repoName.trim(),
      branch: branch.trim() || undefined,
      filePath: filePath.trim(),
      token: token.trim() || undefined,
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Link a repo containing a requirements markdown file. ProductOS reads it, translates each
        requirement into a task, and keeps syncing automatically whenever the file changes.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            value={repoOwner}
            onChange={(e) => setRepoOwner(e.target.value)}
            placeholder="Owner (user or org)"
            aria-label="Repo owner"
          />
          <Input
            value={repoName}
            onChange={(e) => setRepoName(e.target.value)}
            placeholder="Repository name"
            aria-label="Repo name"
          />
          <Input
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            placeholder="Branch (optional, default branch if empty)"
            aria-label="Branch"
          />
          <Input
            value={filePath}
            onChange={(e) => setFilePath(e.target.value)}
            placeholder="business-requirements.md"
            aria-label="Requirements file path"
          />
        </div>
        <Input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Personal access token (only needed for private repos)"
          aria-label="GitHub token"
          autoComplete="off"
        />
        <Button type="submit" disabled={!canSubmit}>
          <Github /> {link.isPending ? 'Checking repo…' : 'Link repository'}
        </Button>
      </form>
    </div>
  );
}

function LinkedView({
  projectId,
  integration,
}: {
  projectId: string;
  integration: GithubIntegrationView;
}) {
  const sync = useSyncGithub(projectId);
  const unlink = useUnlinkGithub(projectId);

  const repoUrl = `https://github.com/${integration.repoOwner}/${integration.repoName}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={repoUrl}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          {integration.repoOwner}/{integration.repoName}
        </a>
        <Badge variant="secondary">{integration.branch ?? 'default branch'}</Badge>
        <Badge variant="outline">{integration.filePath}</Badge>
        {integration.hasToken && <Badge variant="outline">private token stored</Badge>}
      </div>

      <div className="space-y-1 text-sm text-muted-foreground">
        <p>
          {integration.lastSyncedAt
            ? `Last synced ${new Date(integration.lastSyncedAt).toLocaleString()}` +
              (integration.lastSyncNote ? ` — ${integration.lastSyncNote}` : '')
            : 'Not synced yet — tasks are generated on the first sync.'}
        </p>
        <p className="text-xs">
          The file is also checked automatically in the background; new requirements become tasks
          without any action needed here.
        </p>
        {integration.lastSyncError && (
          <p className="flex items-center gap-1.5 text-destructive">
            <AlertCircle className="size-4 shrink-0" /> {integration.lastSyncError}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => sync.mutate({})} disabled={sync.isPending}>
          <RefreshCw className={sync.isPending ? 'animate-spin' : undefined} />
          {sync.isPending ? 'Syncing…' : 'Sync now'}
        </Button>
        <Button
          variant="secondary"
          onClick={() => sync.mutate({ force: true })}
          disabled={sync.isPending}
          title="Re-run task generation even if the file hasn't changed"
        >
          Force re-generate
        </Button>
        <Button
          variant="ghost"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => unlink.mutate()}
          disabled={unlink.isPending}
        >
          <Unlink /> Unlink
        </Button>
      </div>
    </div>
  );
}

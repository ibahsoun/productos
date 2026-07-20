import { useState } from 'react';
import { Copy, Pencil, Trash2, UserPlus, Users } from 'lucide-react';
import type { Collaborator, Project } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Widget } from '@/components/Widget';
import { EmptyState } from '@/components/EmptyState';
import { useToast } from '@/components/ui/toast';
import { useCollaborators, useDeleteCollaborator } from '../../api/useCollaborators';
import { CollaboratorFormDialog } from '../CollaboratorFormDialog';

const ROLE_LABELS: Record<Collaborator['role'], string> = {
  dev: 'Developer',
  pm: 'Product manager',
  qa: 'QA',
  marketing: 'Marketing',
  beta_tester: 'Beta tester',
};

/** "Equity 2.5%" / "Contract $3,000/mo" / "Stipend $500/mo" / "Volunteer". */
function compensationSummary(c: Collaborator): string {
  if (c.compensation === 'equity') {
    return c.equityPercent != null ? `Equity ${c.equityPercent}%` : 'Equity';
  }
  if (c.compensation === 'volunteer') return 'Volunteer';
  const label = c.compensation === 'contract' ? 'Contract' : 'Stipend';
  return c.stipendAmount != null ? `${label} $${c.stipendAmount.toLocaleString()}/mo` : label;
}

/**
 * The people building the product with you — dev/PM/QA/marketing/beta-testers —
 * with their compensation terms and a shareable invite link each.
 */
export function CollaboratorsTab({ project }: { project: Project }) {
  const collaborators = useCollaborators(project.id);
  const deleteCollaborator = useDeleteCollaborator(project.id);
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Collaborator | undefined>();
  const [removing, setRemoving] = useState<Collaborator | undefined>();

  const openInvite = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const copyInviteLink = async (c: Collaborator) => {
    const link = `${window.location.origin}/invite/${c.inviteToken}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Invite link copied', `Send it to ${c.name} to accept.`);
    } catch {
      toast.error('Couldn’t copy', link);
    }
  };

  const rows = collaborators.data ?? [];

  return (
    <>
      <Widget
        title="Collaborators"
        icon={Users}
        error={collaborators.isError}
        onRetry={() => collaborators.refetch()}
        action={
          <Button size="sm" onClick={openInvite}>
            <UserPlus /> Invite collaborator
          </Button>
        }
      >
        {collaborators.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No collaborators yet"
            description="Invite devs, PMs, QA, marketing or beta testers — each gets a shareable invite link with their terms."
            action={
              <Button size="sm" onClick={openInvite}>
                <UserPlus /> Invite collaborator
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar name={c.name} className="size-8" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{c.email}</p>
                </div>
                <span className="hidden text-xs text-muted-foreground md:inline">
                  {compensationSummary(c)}
                </span>
                <Badge variant="secondary">{ROLE_LABELS[c.role]}</Badge>
                <Badge
                  variant={
                    c.status === 'active'
                      ? 'default'
                      : c.status === 'declined'
                        ? 'destructive'
                        : 'outline'
                  }
                >
                  {c.status}
                </Badge>
                <div className="flex items-center">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Copy invite link for ${c.name}`}
                    title="Copy invite link"
                    onClick={() => copyInviteLink(c)}
                  >
                    <Copy />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${c.name}`}
                    onClick={() => {
                      setEditing(c);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Remove ${c.name}`}
                    onClick={() => setRemoving(c)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Widget>

      <CollaboratorFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        projectId={project.id}
        collaborator={editing}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(undefined)}
        onConfirm={() => {
          if (removing) deleteCollaborator.mutate(removing.id);
          setRemoving(undefined);
        }}
        title="Remove collaborator?"
        description={`“${removing?.name}” will lose their invite link and be removed from this project.`}
        confirmLabel="Remove"
        destructive
      />
    </>
  );
}

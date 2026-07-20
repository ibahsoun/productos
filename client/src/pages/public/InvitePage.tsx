import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Boxes, CheckCircle2, Link2Off, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';

interface PublicInvite {
  projectName: string;
  name: string;
  role: string;
  compensation: string;
  equityPercent?: number;
  stipendAmount?: number;
  status: 'invited' | 'active' | 'declined';
}

const ROLE_LABELS: Record<string, string> = {
  dev: 'Developer',
  pm: 'Product manager',
  qa: 'QA',
  marketing: 'Marketing',
  beta_tester: 'Beta tester',
};

function compensationSummary(invite: PublicInvite): string {
  if (invite.compensation === 'equity') {
    return invite.equityPercent != null ? `${invite.equityPercent}% equity` : 'Equity';
  }
  if (invite.compensation === 'volunteer') return 'Volunteer position';
  const label = invite.compensation === 'contract' ? 'Contract' : 'Stipend';
  return invite.stipendAmount != null
    ? `${label} — $${invite.stipendAmount.toLocaleString()}/mo`
    : label;
}

/**
 * Public collaborator-invite page (no sign-in): /invite/:token. Shows the project,
 * role and terms; the invitee accepts or declines.
 */
export function InvitePage() {
  const { token = '' } = useParams<{ token: string }>();
  const [responded, setResponded] = useState<'active' | 'declined' | null>(null);

  const invite = useQuery({
    queryKey: ['public-invite', token],
    queryFn: async () => {
      const { data } = await apiClient.get<PublicInvite>(`/public/invites/${token}`);
      return data;
    },
    enabled: Boolean(token),
    retry: false,
  });

  const respond = useMutation({
    mutationFn: async (accept: boolean) => {
      const { data } = await apiClient.post<{ status: 'active' | 'declined' }>(
        `/public/invites/${token}/respond`,
        { accept },
      );
      return data;
    },
    onSuccess: (data) => setResponded(data.status),
  });

  const status = responded ?? invite.data?.status;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-ai-glow" aria-hidden />

      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-3 inline-flex size-11 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Boxes className="size-6" />
          </span>
          <h1 className="text-xl font-semibold tracking-[-0.01em]">ProductOS</h1>
        </div>

        <div className="rounded-lg border border-border bg-card p-6">
          {invite.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : invite.isError ? (
            <CenterState
              icon={<Link2Off className="size-8 text-muted-foreground" />}
              title="This invite link is no longer valid"
              body="It may have been revoked. Ask the project owner for a fresh link."
            />
          ) : invite.data ? (
            status === 'active' ? (
              <CenterState
                icon={<CheckCircle2 className="size-8 text-primary" />}
                title={responded ? 'You’re in!' : 'Invite already accepted'}
                body={`You’ve joined ${invite.data.projectName} as ${ROLE_LABELS[invite.data.role] ?? invite.data.role}. The project owner has been notified.`}
              />
            ) : status === 'declined' ? (
              <CenterState
                icon={<XCircle className="size-8 text-muted-foreground" />}
                title="Invite declined"
                body="No problem — the project owner has been notified."
              />
            ) : (
              <div className="text-center">
                <h2 className="text-base font-semibold">
                  {invite.data.name}, you’ve been invited to join{' '}
                  <span className="text-primary">{invite.data.projectName}</span>
                </h2>
                <dl className="mt-4 space-y-2 rounded-md border border-border bg-background/60 p-4 text-left text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Role</dt>
                    <dd className="font-medium">
                      {ROLE_LABELS[invite.data.role] ?? invite.data.role}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">Terms</dt>
                    <dd className="font-medium">{compensationSummary(invite.data)}</dd>
                  </div>
                </dl>

                {respond.isError && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    {getApiErrorMessage(respond.error)}
                  </p>
                )}

                <div className="mt-5 flex items-center justify-center gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => respond.mutate(false)}
                    disabled={respond.isPending}
                  >
                    Decline
                  </Button>
                  <Button onClick={() => respond.mutate(true)} disabled={respond.isPending}>
                    {respond.isPending && <Loader2 className="animate-spin" />}
                    Accept invite
                  </Button>
                </div>
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}

function CenterState({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      {icon}
      <h2 className="mt-3 text-base font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

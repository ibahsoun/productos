import { useMemo, useState, type CSSProperties } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  FlaskConical,
  Link2,
  MessageSquare,
  Pencil,
  Plus,
  Rocket,
  Star,
  Trash2,
  Users,
  Waves,
} from 'lucide-react';
import type { BetaWave, DeploymentPhase, Project, WaveStatus } from '@productos/shared';
import { DEPLOYMENT_PHASES, WAVE_STATUSES } from '@productos/shared';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Widget } from '@/components/Widget';
import { shortDate } from '@/lib/format';
import {
  useDeleteWave,
  useProjectFeatures,
  useUpdateWave,
  useWaveFeedback,
  useWaves,
} from '../../api/useBeta';
import { humanize } from '../../lib/labels';
import { WaveFormDialog } from '../WaveFormDialog';

const PHASE_META: Record<DeploymentPhase, { label: string; explainer: string; icon: LucideIcon }> =
  {
    alpha: {
      label: 'Alpha testers',
      explainer: 'Hands-on internal/friendly testers hammer the rough build first',
      icon: FlaskConical,
    },
    beta: {
      label: 'Beta testers',
      explainer: 'Give each wave of testers ~5 core features and collect feedback',
      icon: FlaskConical,
    },
    pilot: {
      label: 'Pilot release',
      explainer: 'Open up to a small group of real users and validate at scale',
      icon: Users,
    },
    launch: {
      label: 'Go-to-market · v1.0.0',
      explainer: 'GTM push: ship v1.0.0 to everyone and keep iterating on feedback',
      icon: Rocket,
    },
  };

// Wave status pills reuse existing domain tokens (planned/active/done palettes).
const WAVE_STATUS_TOKENS: Record<WaveStatus, { fg: string; bg: string }> = {
  planned: { fg: '--roadmap-planned-fg', bg: '--roadmap-planned-bg' },
  active: { fg: '--project-active-fg', bg: '--project-active-bg' },
  completed: { fg: '--task-done-fg', bg: '--task-done-bg' },
};

function pillStyle(fg: string, bg: string): CSSProperties {
  return { color: `var(${fg})`, backgroundColor: `var(${bg})` };
}

/** Beta & Releases: the rollout journey (beta → pilot → launch) driven by waves. */
export function BetaTab({ project }: { project: Project }) {
  const waves = useWaves(project.id);
  const features = useProjectFeatures(project.id);
  const deleteWave = useDeleteWave(project.id);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BetaWave | undefined>(undefined);
  const [deleting, setDeleting] = useState<BetaWave | undefined>(undefined);

  const waveList = waves.data ?? [];

  // Active phase = phase of the latest (highest order) non-completed wave.
  const activePhase = useMemo<DeploymentPhase | undefined>(() => {
    const open = waveList.filter((w) => w.status !== 'completed');
    return open.length > 0 ? open[open.length - 1].phase : undefined;
  }, [waveList]);

  const phaseState = (phase: DeploymentPhase): 'done' | 'active' | 'upcoming' => {
    if (phase === activePhase) return 'active';
    const inPhase = waveList.filter((w) => w.phase === phase);
    if (inPhase.length > 0 && inPhase.every((w) => w.status === 'completed')) return 'done';
    return 'upcoming';
  };

  const featureTitles = useMemo(
    () => new Map((features.data ?? []).map((f) => [f.id, f.title])),
    [features.data],
  );

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };
  const openEdit = (wave: BetaWave) => {
    setEditing(wave);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      {/* Deployment steps strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {DEPLOYMENT_PHASES.map((phase, i) => {
          const meta = PHASE_META[phase];
          const state = phaseState(phase);
          const Icon = state === 'done' ? Check : meta.icon;
          return (
            <div
              key={phase}
              className={cn(
                'rounded-lg border bg-card p-4',
                state === 'active' ? 'border-primary/50 shadow-sm' : 'border-border',
                state === 'upcoming' && 'opacity-70',
              )}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'inline-flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4',
                    state === 'done' && 'bg-primary text-primary-foreground',
                    state === 'active' && 'bg-primary/15 text-primary',
                    state === 'upcoming' && 'bg-muted text-muted-foreground',
                  )}
                >
                  <Icon />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    <span className="mr-1.5 text-xs font-medium text-muted-foreground">
                      {i + 1}.
                    </span>
                    {meta.label}
                  </p>
                  {state === 'active' && (
                    <p className="font-label text-[11px] font-medium uppercase tracking-[0.02em] text-primary">
                      In progress
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{meta.explainer}</p>
            </div>
          );
        })}
      </div>

      {/* Waves */}
      <Widget
        title="Waves"
        icon={Waves}
        error={waves.isError}
        onRetry={() => waves.refetch()}
        action={
          <Button variant="secondary" size="sm" onClick={openCreate}>
            <Plus /> New wave
          </Button>
        }
      >
        {waves.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : waveList.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="No waves yet"
            description="Create a wave, pick ~5 features, and send testers its feedback link."
            action={
              <Button size="sm" onClick={openCreate}>
                <Plus /> New wave
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {waveList.map((wave) => (
              <WaveCard
                key={wave.id}
                project={project}
                wave={wave}
                featureTitles={featureTitles}
                onEdit={() => openEdit(wave)}
                onDelete={() => setDeleting(wave)}
              />
            ))}
          </div>
        )}
      </Widget>

      <WaveFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        project={project}
        wave={editing}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) deleteWave.mutate(deleting.id, { onSuccess: () => setDeleting(undefined) });
        }}
        title="Delete wave?"
        description={
          deleting ? `“${deleting.name}” and its feedback link will stop working.` : undefined
        }
        confirmLabel="Delete wave"
        destructive
        loading={deleteWave.isPending}
      />
    </div>
  );
}

function WaveCard({
  project,
  wave,
  featureTitles,
  onEdit,
  onDelete,
}: {
  project: Project;
  wave: BetaWave;
  featureTitles: Map<string, string>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const toast = useToast();
  const updateWave = useUpdateWave(project.id);
  const feedback = useWaveFeedback(project.id, wave.id);
  const [expanded, setExpanded] = useState(false);

  const feedbackLink = `${window.location.origin}/feedback/${wave.feedbackToken}`;
  const entries = feedback.data ?? [];
  const statusToken = WAVE_STATUS_TOKENS[wave.status];

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(feedbackLink);
      toast.success('Feedback link copied', 'Send it to your beta testers.');
    } catch {
      toast.error('Couldn’t copy link', feedbackLink);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">{wave.name}</h3>
        <Badge variant="secondary">{PHASE_META[wave.phase].label}</Badge>
        <span
          className="inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-xs font-medium uppercase tracking-[0.02em]"
          style={pillStyle(statusToken.fg, statusToken.bg)}
        >
          {wave.status}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <select
            aria-label="Wave status"
            value={wave.status}
            onChange={(e) =>
              updateWave.mutate({ id: wave.id, patch: { status: e.target.value as WaveStatus } })
            }
            disabled={updateWave.isPending}
            className="h-8 rounded border border-input bg-transparent px-2 text-xs text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
          >
            {WAVE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
          <Button variant="ghost" size="icon" className="size-8" aria-label="Edit wave" onClick={onEdit}>
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label="Delete wave"
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {wave.featureIds.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {wave.featureIds.map((fid) => (
            <span
              key={fid}
              className="inline-flex max-w-56 items-center truncate rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs text-foreground"
            >
              {featureTitles.get(fid) ?? 'Removed feature'}
            </span>
          ))}
        </div>
      )}

      {wave.notes && <p className="mt-3 text-sm text-muted-foreground">{wave.notes}</p>}

      {/* Feedback link for testers */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-border bg-muted/40 px-3 py-2">
        <Link2 className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
          {feedbackLink}
        </code>
        <Button variant="secondary" size="sm" onClick={copyLink}>
          <Copy /> Copy feedback link
        </Button>
      </div>

      {/* Collected feedback */}
      <div className="mt-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1.5 rounded px-1 py-0.5 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_35%,transparent)]"
        >
          <MessageSquare className="size-4 text-muted-foreground" />
          Feedback
          <Badge variant="secondary">{feedback.isLoading ? '…' : entries.length}</Badge>
          <ChevronDown
            className={cn('size-4 text-muted-foreground transition-transform', expanded && 'rotate-180')}
          />
        </button>

        {expanded &&
          (feedback.isError ? (
            <ErrorState
              className="mt-2 py-6"
              title="Couldn’t load feedback"
              onRetry={() => feedback.refetch()}
            />
          ) : feedback.isLoading ? (
            <div className="mt-2 space-y-2">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <p className="mt-2 rounded border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
              No feedback yet — share the link above with your testers.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id} className="py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">
                      {entry.testerName || 'Anonymous tester'}
                    </span>
                    <span className="text-xs text-muted-foreground">on</span>
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      {featureTitles.get(entry.featureId) ?? 'Removed feature'}
                    </span>
                    {entry.rating ? <StarRow rating={entry.rating} /> : null}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {shortDate(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{entry.comment}</p>
                </li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  );
}

/** Read-only 1–5 star display. */
function StarRow({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={cn(
            'size-3.5',
            i <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40',
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}

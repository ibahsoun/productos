import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Copy,
  Lightbulb,
  Loader2,
  Package,
  Pencil,
  Plus,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import type { Feature, FeatureStatus, Project } from '@productos/shared';
import { FEATURE_STATUSES } from '@productos/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Markdown } from '@/components/Markdown';
import { humanize } from '../../lib/labels';
import { useCreateFeature, useDeleteFeature, useFeatures, useUpdateFeature } from '../../api/useFeatures';
import { useBundleSplit, useSuggestFeatures, type FeatureSuggestion } from '../../api/useProjectAi';
import { FeatureFormDialog } from '../FeatureFormDialog';
import { FeatureCopilot } from '../FeatureCopilot';

/** suggested → validated → in_testing → shipped (undefined at the end of the line). */
const NEXT_STATUS: Partial<Record<FeatureStatus, FeatureStatus>> = {
  suggested: 'validated',
  validated: 'in_testing',
  in_testing: 'shipped',
};

const SOURCE_LABELS: Record<string, string> = {
  ai: 'AI',
  chatbot: 'Chatbot',
  beta_feedback: 'Beta feedback',
};

/** The feature pipeline: copilot chat, AI actions, and a 4-column status board. */
export function FeaturesTab({ project }: { project: Project }) {
  const features = useFeatures(project.id);
  const updateFeature = useUpdateFeature(project.id);
  const deleteFeature = useDeleteFeature(project.id);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Feature | undefined>();
  const [deleting, setDeleting] = useState<Feature | undefined>();
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [bundleOpen, setBundleOpen] = useState(false);

  const suggest = useSuggestFeatures(project.id);
  const bundleSplit = useBundleSplit(project.id);

  const list = features.data ?? [];
  const byStatus = useMemo(() => {
    const map = new Map<FeatureStatus, Feature[]>(FEATURE_STATUSES.map((s) => [s, []]));
    for (const f of list) map.get(f.status)?.push(f);
    return map;
  }, [list]);

  const aiFeatures = list.filter((f) => f.isAi);
  const aiMonthlyTotal = aiFeatures.reduce((sum, f) => sum + (f.aiMonthlyCost ?? 0), 0);

  /** Features per target version (natural sort, "Unplanned" last) — the release-load view. */
  const versionLoad = useMemo(() => {
    const counts = new Map<string, number>();
    let unplanned = 0;
    for (const f of list) {
      const version = f.targetVersion?.trim();
      if (version) counts.set(version, (counts.get(version) ?? 0) + 1);
      else unplanned += 1;
    }
    const entries = Array.from(counts.entries()).sort(([a], [b]) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }),
    );
    return { entries, unplanned };
  }, [list]);

  if (features.isError) {
    return <ErrorState title="Couldn’t load features" onRetry={() => features.refetch()} />;
  }

  return (
    <div className="space-y-4">
      <FeatureCopilot project={project} />

      {/* Header: counts by status + actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FEATURE_STATUSES.map((status) => (
            <Badge key={status} variant="secondary">
              {humanize(status)} · {byStatus.get(status)?.length ?? 0}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={suggest.isPending}
            onClick={() => suggest.mutate(undefined, { onSuccess: () => setSuggestOpen(true) })}
          >
            {suggest.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {suggest.isPending ? 'Generating…' : 'Suggest features'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={bundleSplit.isPending}
            onClick={() => bundleSplit.mutate(undefined, { onSuccess: () => setBundleOpen(true) })}
          >
            {bundleSplit.isPending ? <Loader2 className="animate-spin" /> : <Package />}
            {bundleSplit.isPending ? 'Analyzing…' : 'Bundle split'}
          </Button>
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus /> New feature
          </Button>
        </div>
      </div>

      {/* Version load strip — how many features each release is carrying */}
      {versionLoad.entries.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {versionLoad.entries.map(([version, count]) => (
            <VersionLoadChip key={version} label={version} count={count} />
          ))}
          {versionLoad.unplanned > 0 && (
            <VersionLoadChip label="Unplanned" count={versionLoad.unplanned} />
          )}
        </div>
      )}

      {/* Pipeline board */}
      {features.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No features yet"
          description="Add one manually, ask the copilot, or let AI suggest a batch."
          action={
            <Button size="sm" onClick={() => setFormOpen(true)}>
              <Plus /> New feature
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURE_STATUSES.map((status) => {
            const column = byStatus.get(status) ?? [];
            return (
              <section key={status} className="rounded-lg border border-border bg-muted/30 p-3">
                <h3 className="mb-2 flex items-center justify-between px-1 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
                  {humanize(status)}
                  <span className="tabular-nums">{column.length}</span>
                </h3>
                {column.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                    Nothing here
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {column.map((feature) => (
                      <FeatureCard
                        key={feature.id}
                        feature={feature}
                        onAdvance={
                          NEXT_STATUS[feature.status]
                            ? () =>
                                updateFeature.mutate({
                                  id: feature.id,
                                  patch: { status: NEXT_STATUS[feature.status] },
                                })
                            : undefined
                        }
                        onEdit={() => setEditing(feature)}
                        onDelete={() => setDeleting(feature)}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* AI unit-economics footer — the cost input for bundle offers */}
      {aiFeatures.length > 0 && (
        <p className="text-xs text-muted-foreground">
          AI running cost: ${aiMonthlyTotal.toLocaleString()}/mo across {aiFeatures.length}{' '}
          {aiFeatures.length === 1 ? 'feature' : 'features'}
        </p>
      )}

      <FeatureFormDialog
        open={formOpen || Boolean(editing)}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        projectId={project.id}
        feature={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) deleteFeature.mutate(deleting.id);
          setDeleting(undefined);
        }}
        title="Delete feature?"
        description={deleting ? `“${deleting.title}” will be permanently removed.` : undefined}
        confirmLabel="Delete feature"
        destructive
      />

      <SuggestionsDialog
        open={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        projectId={project.id}
        suggestions={suggest.data ?? []}
      />

      <BundleSplitDialog
        open={bundleOpen}
        onClose={() => setBundleOpen(false)}
        markdown={bundleSplit.data ?? ''}
      />
    </div>
  );
}

/** How many features a version can carry before the chip warns about release overload. */
const VERSION_LOAD_LIMIT = 7;

/** "v1.0.0 — 4 features"; over the limit it tints amber and warns about overload. */
function VersionLoadChip({ label, count }: { label: string; count: number }) {
  const overloaded = count > VERSION_LOAD_LIMIT;
  return (
    <span
      title={overloaded ? 'Consider moving some features to a later version' : undefined}
      className={
        overloaded
          ? 'inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400'
          : 'inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium text-muted-foreground'
      }
    >
      {overloaded && <AlertTriangle className="size-3.5 shrink-0" aria-hidden />}
      {label} — {count} {count === 1 ? 'feature' : 'features'}
    </span>
  );
}

/** Compact pipeline card: title, badges, advance / edit / delete actions. */
function FeatureCard({
  feature,
  onAdvance,
  onEdit,
  onDelete,
}: {
  feature: Feature;
  onAdvance?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const sourceLabel = SOURCE_LABELS[feature.source];
  return (
    <li className="rounded-md border border-border bg-card p-3 transition-shadow hover:shadow-sm">
      <p className="text-sm font-medium leading-snug">{feature.title}</p>
      {feature.description && (
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{feature.description}</p>
      )}
      {(sourceLabel ||
        feature.environment !== 'none' ||
        feature.isAi ||
        feature.bundle ||
        feature.targetVersion) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {sourceLabel && (
            <Badge variant="outline" className="px-2 text-[10px]">
              {sourceLabel}
            </Badge>
          )}
          {feature.environment !== 'none' && (
            <Badge variant="secondary" className="px-2 text-[10px]">
              {feature.environment.toUpperCase()}
            </Badge>
          )}
          {feature.isAi && (
            <Badge className="px-2 text-[10px]">
              AI · ${(feature.aiMonthlyCost ?? 0).toLocaleString()}/mo
            </Badge>
          )}
          {feature.bundle && (
            <Badge variant="outline" className="px-2 text-[10px]">
              {feature.bundle}
            </Badge>
          )}
          {feature.targetVersion && (
            <Badge variant="outline" className="gap-1 px-2 text-[10px]">
              <Tag className="size-2.5" aria-hidden />
              {feature.targetVersion}
            </Badge>
          )}
        </div>
      )}
      <div className="mt-2 flex items-center justify-end gap-0.5">
        {onAdvance && (
          <CardAction label={`Move to ${humanize(NEXT_STATUS[feature.status] ?? '')}`} onClick={onAdvance}>
            <ChevronRight />
          </CardAction>
        )}
        <CardAction label="Edit feature" onClick={onEdit}>
          <Pencil />
        </CardAction>
        <CardAction label="Delete feature" onClick={onDelete} destructive>
          <Trash2 />
        </CardAction>
      </div>
    </li>
  );
}

function CardAction({
  label,
  onClick,
  destructive,
  children,
}: {
  label: string;
  onClick: () => void;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={
        destructive
          ? 'inline-flex size-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive [&_svg]:size-3.5'
          : 'inline-flex size-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-3.5'
      }
    >
      {children}
    </button>
  );
}

/** Dialog listing AI-suggested features; each can be added (source `ai`) or all at once. */
function SuggestionsDialog({
  open,
  onClose,
  projectId,
  suggestions,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  suggestions: FeatureSuggestion[];
}) {
  const createFeature = useCreateFeature(projectId);
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [addingAll, setAddingAll] = useState(false);

  const add = (index: number) => {
    createFeature.mutate(
      { ...suggestions[index], source: 'ai' },
      { onSuccess: () => setAdded((prev) => new Set(prev).add(index)) },
    );
  };

  const addAll = async () => {
    setAddingAll(true);
    try {
      for (let i = 0; i < suggestions.length; i++) {
        if (added.has(i)) continue;
        await createFeature.mutateAsync({ ...suggestions[i], source: 'ai' });
        setAdded((prev) => new Set(prev).add(i));
      }
      onClose();
    } catch {
      // The mutation hook already toasts the error; keep the dialog open.
    } finally {
      setAddingAll(false);
    }
  };

  const remaining = suggestions.length - added.size;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Suggested features"
      description="AI-generated ideas based on this project — add the ones worth pursuing."
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button type="button" size="sm" disabled={addingAll || remaining === 0} onClick={addAll}>
            {addingAll && <Loader2 className="animate-spin" />}
            {addingAll ? 'Adding…' : 'Add all'}
          </Button>
        </>
      }
    >
      {suggestions.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">No suggestions came back.</p>
      ) : (
        <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
          {suggestions.map((suggestion, i) => {
            const isAdded = added.has(i);
            return (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-md border border-border bg-card/60 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-snug">{suggestion.title}</p>
                  {suggestion.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{suggestion.description}</p>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  disabled={isAdded || createFeature.isPending}
                  onClick={() => add(i)}
                >
                  {isAdded ? <Check /> : <Plus />}
                  {isAdded ? 'Added' : 'Add'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}

/** Dialog rendering the AI's bundle-split proposal (markdown) with a copy action. */
function BundleSplitDialog({
  open,
  onClose,
  markdown,
}: {
  open: boolean;
  onClose: () => void;
  markdown: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    setCopied(true);
    void navigator.clipboard?.writeText(markdown).catch(() => {});
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Bundle split"
      description="How AI would split this app’s features into bundles, factoring AI running costs."
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button type="button" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="max-h-[60vh] overflow-y-auto pr-1">
        <Markdown content={markdown} />
      </div>
    </Dialog>
  );
}

import { useMemo, useState } from 'react';
import { Check, ExternalLink, Minus, Pencil, Plus, Swords, Table2, Trash2 } from 'lucide-react';
import type { Competitor, Project } from '@productos/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { Widget } from '@/components/Widget';
import { useCompetitors, useDeleteCompetitor } from '../../api/useCompetitors';
import { useFeatures } from '../../api/useFeatures';
import { CompetitorFormDialog } from '../CompetitorFormDialog';

/**
 * Competitor research: cards with pricing/strengths/weaknesses per competitor,
 * plus a feature comparison matrix of you vs. every competitor.
 */
export function CompetitorsTab({ project }: { project: Project }) {
  const competitors = useCompetitors(project.id);
  const features = useFeatures(project.id);
  const deleteCompetitor = useDeleteCompetitor(project.id);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Competitor | undefined>();
  const [removing, setRemoving] = useState<Competitor | undefined>();

  const rows = competitors.data ?? [];
  const myFeatures = features.data ?? [];

  const openAdd = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  /**
   * Matrix rows: union of your feature titles and every competitor's features,
   * deduped case-insensitively (your casing wins when both exist).
   */
  const matrixRows = useMemo(() => {
    const byKey = new Map<string, string>();
    for (const f of myFeatures) {
      const key = f.title.trim().toLowerCase();
      if (key && !byKey.has(key)) byKey.set(key, f.title.trim());
    }
    for (const c of rows) {
      for (const title of c.features) {
        const key = title.trim().toLowerCase();
        if (key && !byKey.has(key)) byKey.set(key, title.trim());
      }
    }
    const mine = new Set(myFeatures.map((f) => f.title.trim().toLowerCase()));
    return Array.from(byKey.entries()).map(([key, title]) => ({
      key,
      title,
      you: mine.has(key),
      byCompetitor: rows.map((c) => c.features.some((t) => t.trim().toLowerCase() === key)),
    }));
  }, [myFeatures, rows]);

  return (
    <div className="space-y-4">
      <Widget
        title="Competitors"
        icon={Swords}
        error={competitors.isError}
        onRetry={() => competitors.refetch()}
        action={
          <Button size="sm" onClick={openAdd}>
            <Plus /> Add competitor
          </Button>
        }
      >
        {competitors.isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Swords}
            title="No competitors yet"
            description="Add the products you're up against to compare pricing and features side by side."
            action={
              <Button size="sm" onClick={openAdd}>
                <Plus /> Add competitor
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {rows.map((c) => (
              <CompetitorCard
                key={c.id}
                competitor={c}
                onEdit={() => {
                  setEditing(c);
                  setFormOpen(true);
                }}
                onDelete={() => setRemoving(c)}
              />
            ))}
          </div>
        )}
      </Widget>

      {rows.length > 0 && (
        <Widget title="Comparison matrix" icon={Table2}>
          {matrixRows.length === 0 ? (
            <p className="rounded-md border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
              Add features to your project or to a competitor to compare them here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-max border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2 pr-4 text-left font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
                      Feature
                    </th>
                    <th className="px-4 py-2 text-center align-top">
                      <span className="block text-sm font-semibold text-foreground">You</span>
                      <span className="block max-w-40 truncate text-[11px] font-normal text-muted-foreground">
                        {project.name}
                      </span>
                    </th>
                    {rows.map((c) => (
                      <th key={c.id} className="px-4 py-2 text-center align-top">
                        <span className="block text-sm font-semibold text-foreground">
                          {c.name}
                        </span>
                        {c.pricing && (
                          <span className="block max-w-40 truncate text-[11px] font-normal text-muted-foreground">
                            {c.pricing}
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {matrixRows.map((row) => (
                    <tr key={row.key}>
                      <td className="max-w-64 py-2 pr-4 text-foreground">{row.title}</td>
                      <MatrixCell present={row.you} label={`You — ${row.title}`} />
                      {rows.map((c, i) => (
                        <MatrixCell
                          key={c.id}
                          present={row.byCompetitor[i]}
                          label={`${c.name} — ${row.title}`}
                        />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Widget>
      )}

      <CompetitorFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        projectId={project.id}
        competitor={editing}
      />

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(undefined)}
        onConfirm={() => {
          if (removing) deleteCompetitor.mutate(removing.id);
          setRemoving(undefined);
        }}
        title="Remove competitor?"
        description={
          removing ? `“${removing.name}” and its research notes will be removed.` : undefined
        }
        confirmLabel="Remove"
        destructive
      />
    </div>
  );
}

/** Present = check, absent = muted dash; the label keeps cells readable for screen readers. */
function MatrixCell({ present, label }: { present: boolean; label: string }) {
  return (
    <td className="px-4 py-2 text-center">
      {present ? (
        <Check className="mx-auto size-4 text-primary" role="img" aria-label={`${label}: yes`} />
      ) : (
        <Minus
          className="mx-auto size-4 text-muted-foreground/40"
          role="img"
          aria-label={`${label}: no`}
        />
      )}
    </td>
  );
}

/** One competitor's research card: pricing, features, strengths/weaknesses/notes. */
function CompetitorCard({
  competitor,
  onEdit,
  onDelete,
}: {
  competitor: Competitor;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="rounded-lg border border-border bg-card p-4 transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">{competitor.name}</h3>
          {competitor.website && (
            <a
              href={competitor.website}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex max-w-full items-center gap-1 text-xs text-primary hover:underline"
            >
              <ExternalLink className="size-3 shrink-0" />
              <span className="truncate">{competitor.website}</span>
            </a>
          )}
        </div>
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            aria-label={`Edit ${competitor.name}`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-destructive"
            aria-label={`Remove ${competitor.name}`}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {competitor.pricing && (
        <p className="mt-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Pricing:</span> {competitor.pricing}
        </p>
      )}

      {competitor.features.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {competitor.features.map((f) => (
            <Badge key={f} variant="outline" className="px-2 text-[10px]">
              {f}
            </Badge>
          ))}
        </div>
      )}

      {(competitor.strengths || competitor.weaknesses || competitor.notes) && (
        <dl className="mt-3 space-y-2 border-t border-border pt-3">
          {competitor.strengths && <ResearchRow label="Strengths" value={competitor.strengths} />}
          {competitor.weaknesses && (
            <ResearchRow label="Weaknesses" value={competitor.weaknesses} />
          )}
          {competitor.notes && <ResearchRow label="Notes" value={competitor.notes} />}
        </dl>
      )}
    </article>
  );
}

function ResearchRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-xs text-foreground">{value}</dd>
    </div>
  );
}

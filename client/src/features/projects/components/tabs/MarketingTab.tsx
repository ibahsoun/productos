import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { MarketingItem, MarketingKind, MarketingStatus, Project } from '@productos/shared';
import { MARKETING_STATUSES } from '@productos/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { Markdown } from '@/components/Markdown';
import { Widget } from '@/components/Widget';
import { humanize } from '../../lib/labels';
import {
  useCreateMarketingItem,
  useDeleteMarketingItem,
  useMarketingItems,
  useUpdateMarketingItem,
} from '../../api/useMarketing';
import { useGrowthTips } from '../../api/useProjectAi';
import { MarketingItemFormDialog } from '../MarketingItemFormDialog';

/** referral + early_bird are growth offers; everything else is a campaign/collaboration. */
const GROWTH_KINDS: readonly MarketingKind[] = ['referral', 'early_bird'];

/** One-click growth-offer templates shown while the section is empty. */
const OFFER_TEMPLATES: { label: string; input: { title: string; kind: MarketingKind } }[] = [
  {
    label: 'Refer & Earn — 1 free month per referral',
    input: { title: 'Refer & Earn — 1 free month per referral', kind: 'referral' },
  },
  {
    label: 'First 50 users — top bundle at the lowest price',
    input: { title: 'First 50 users — top bundle at the lowest price', kind: 'early_bird' },
  },
];

/**
 * Marketing hub: campaigns & collaborations, growth offers (referral / early-bird
 * templates), and AI growth tips based on the project's traction.
 */
export function MarketingTab({ project }: { project: Project }) {
  const items = useMarketingItems(project.id);
  const createItem = useCreateMarketingItem(project.id);
  const deleteItem = useDeleteMarketingItem(project.id);

  const [formOpen, setFormOpen] = useState(false);
  const [formKind, setFormKind] = useState<MarketingKind>('influencer');
  const [editing, setEditing] = useState<MarketingItem | undefined>();
  const [deleting, setDeleting] = useState<MarketingItem | undefined>();
  const [tipsOpen, setTipsOpen] = useState(false);

  const list = items.data ?? [];
  const campaigns = list.filter((i) => !GROWTH_KINDS.includes(i.kind));
  const offers = list.filter((i) => GROWTH_KINDS.includes(i.kind));

  const openCreate = (kind: MarketingKind) => {
    setEditing(undefined);
    setFormKind(kind);
    setFormOpen(true);
  };

  const openEdit = (item: MarketingItem) => {
    setEditing(item);
    setFormOpen(true);
  };

  const loading = items.isLoading;

  return (
    <div className="space-y-4">
      <Widget
        title="Campaigns & collaborations"
        icon={Megaphone}
        error={items.isError}
        onRetry={() => items.refetch()}
        action={
          <Button size="sm" onClick={() => openCreate('influencer')}>
            <Plus /> New campaign
          </Button>
        }
      >
        {loading ? (
          <ListSkeleton />
        ) : campaigns.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No campaigns yet"
            description="Track influencer collabs, organization partnerships, content, ads and events."
            action={
              <Button size="sm" onClick={() => openCreate('influencer')}>
                <Plus /> New campaign
              </Button>
            }
          />
        ) : (
          <MarketingList
            items={campaigns}
            projectId={project.id}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        )}
      </Widget>

      <Widget
        title="Growth offers"
        icon={Gift}
        error={items.isError}
        onRetry={() => items.refetch()}
        action={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setTipsOpen(true)}>
              <Sparkles /> AI growth tips
            </Button>
            <Button size="sm" onClick={() => openCreate('referral')}>
              <Plus /> New offer
            </Button>
          </div>
        }
      >
        {loading ? (
          <ListSkeleton rows={2} />
        ) : offers.length === 0 ? (
          <EmptyState
            icon={Gift}
            title="No growth offers yet"
            description="Reward referrals and early adopters — start from a template or create your own."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {OFFER_TEMPLATES.map((t) => (
                  <Button
                    key={t.input.kind}
                    variant="secondary"
                    size="sm"
                    disabled={createItem.isPending}
                    onClick={() => createItem.mutate(t.input)}
                  >
                    <Plus /> {t.label}
                  </Button>
                ))}
              </div>
            }
          />
        ) : (
          <MarketingList
            items={offers}
            projectId={project.id}
            onEdit={openEdit}
            onDelete={setDeleting}
          />
        )}
      </Widget>

      <MarketingItemFormDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        projectId={project.id}
        item={editing}
        defaultKind={formKind}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) deleteItem.mutate(deleting.id);
          setDeleting(undefined);
        }}
        title="Delete marketing item?"
        description={deleting ? `“${deleting.title}” will be permanently removed.` : undefined}
        confirmLabel="Delete"
        destructive
      />

      <GrowthTipsDialog
        open={tipsOpen}
        onClose={() => setTipsOpen(false)}
        projectId={project.id}
      />
    </div>
  );
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

/** Shared row list: kind badge, partner, inline status select, budget, link, actions. */
function MarketingList({
  items,
  projectId,
  onEdit,
  onDelete,
}: {
  items: MarketingItem[];
  projectId: string;
  onEdit: (item: MarketingItem) => void;
  onDelete: (item: MarketingItem) => void;
}) {
  const updateItem = useUpdateMarketingItem(projectId);

  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.title}</p>
            {item.partner && (
              <p className="truncate text-xs text-muted-foreground">{item.partner}</p>
            )}
          </div>
          <Badge variant="secondary">{humanize(item.kind)}</Badge>
          {item.budget != null && item.budget > 0 && (
            <span className="hidden text-xs tabular-nums text-muted-foreground sm:inline">
              ${item.budget.toLocaleString()}
            </span>
          )}
          <select
            value={item.status}
            aria-label={`Status of ${item.title}`}
            disabled={updateItem.isPending}
            onChange={(e) =>
              updateItem.mutate({
                id: item.id,
                patch: { status: e.target.value as MarketingStatus },
              })
            }
            className="h-8 rounded border border-input bg-transparent px-2 text-xs text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
          >
            {MARKETING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {humanize(s)}
              </option>
            ))}
          </select>
          <div className="flex items-center">
            {item.link && (
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
              >
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open link of ${item.title}`}
                  title="Open link"
                >
                  <ExternalLink />
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground"
              aria-label={`Edit ${item.title}`}
              onClick={() => onEdit(item)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-destructive"
              aria-label={`Delete ${item.title}`}
              onClick={() => onDelete(item)}
            >
              <Trash2 />
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * "Users joined so far" + optional context → POST /ai/growth-tips → markdown
 * with referral / early-bird / collaboration tactics, with a copy action.
 */
function GrowthTipsDialog({
  open,
  onClose,
  projectId,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
}) {
  const tips = useGrowthTips(projectId);
  const [usersJoined, setUsersJoined] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const markdown = tips.data;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(usersJoined, 10);
    tips.mutate({
      usersJoined: Number.isNaN(parsed) ? undefined : Math.max(0, parsed),
      notes: notes.trim() || undefined,
    });
  };

  const copy = () => {
    if (!markdown) return;
    setCopied(true);
    void navigator.clipboard?.writeText(markdown).catch(() => {});
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="AI growth tips"
      description="Referral rewards, early-bird deals and collaboration ideas tuned to this project."
      className={markdown ? 'max-w-2xl' : undefined}
      footer={
        markdown ? (
          <>
            <Button type="button" variant="secondary" size="sm" onClick={copy}>
              {copied ? <Check /> : <Copy />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => tips.reset()}>
              Ask again
            </Button>
            <Button type="button" size="sm" onClick={onClose}>
              Close
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="growth-tips-form" size="sm" disabled={tips.isPending}>
              {tips.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {tips.isPending ? 'Generating…' : 'Get tips'}
            </Button>
          </>
        )
      }
    >
      {markdown ? (
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          <Markdown content={markdown} />
        </div>
      ) : (
        <form id="growth-tips-form" onSubmit={onSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
              Users joined so far
            </span>
            <Input
              type="number"
              min={0}
              step={1}
              value={usersJoined}
              onChange={(e) => setUsersJoined(e.target.value)}
              placeholder="0"
              autoFocus
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
              Context (optional)
            </span>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Launch timing, target audience, budget constraints…"
              className="flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
            />
          </label>
        </form>
      )}
    </Dialog>
  );
}

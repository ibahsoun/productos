import { useMemo, useState, type ReactNode } from 'react';
import { Map as MapIcon, Plus, Search } from 'lucide-react';
import type { RoadmapItem, RoadmapStatus } from '@productos/shared';
import { ROADMAP_STATUSES } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { useRoadmapItems } from '@/features/roadmaps/api/useRoadmap';
import { RoadmapTimeline } from './components/RoadmapTimeline';
import { RoadmapItemCardSkeleton } from './components/RoadmapItemCard';
import { RoadmapDetailSheet } from './components/RoadmapDetailSheet';
import { RoadmapFormDialog } from './components/RoadmapFormDialog';
import { humanize } from './lib/labels';

export function RoadmapsPage() {
  const roadmap = useRoadmapItems();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [editItem, setEditItem] = useState<RoadmapItem | undefined>(undefined);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (roadmap.data ?? []).filter(
      (item) =>
        (status === 'all' || item.status === status) &&
        (q === '' || item.title.toLowerCase().includes(q)),
    );
  }, [roadmap.data, search, status]);

  const selected = useMemo(
    () => (roadmap.data ?? []).find((r) => r.id === selectedId) ?? null,
    [roadmap.data, selectedId],
  );

  const loading = roadmap.isLoading;
  const hasFilters = search.trim() !== '' || status !== 'all';
  const clearFilters = () => {
    setSearch('');
    setStatus('all');
  };

  return (
    <div className="mx-auto max-w-7xl animate-section space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold tracking-tight">Roadmaps</h1>
          <p className="text-muted-foreground">Milestones across your workspace, by quarter.</p>
        </div>
        <Button size="sm" onClick={() => setNewOpen(true)}>
          <Plus />
          New Item
        </Button>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search roadmap…"
            className="pl-9"
          />
        </div>
        <FilterSelect label="Filter by status" value={status} onChange={setStatus}>
          <option value="all">All statuses</option>
          {ROADMAP_STATUSES.map((s: RoadmapStatus) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </FilterSelect>
      </div>

      {roadmap.isError ? (
        <ErrorState title="Couldn’t load the roadmap" onRetry={() => roadmap.refetch()} />
      ) : loading ? (
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, c) => (
            <div key={c} className="min-w-[17rem] flex-1 space-y-2 rounded-lg border border-border bg-muted/30 p-2">
              <RoadmapItemCardSkeleton />
              <RoadmapItemCardSkeleton />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MapIcon}
          title="No roadmap items found"
          description={
            hasFilters
              ? 'Try adjusting your search or filters.'
              : 'Add your first milestone to start building the roadmap.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button size="sm" onClick={() => setNewOpen(true)}>
                <Plus />
                New Item
              </Button>
            )
          }
        />
      ) : (
        <RoadmapTimeline items={filtered} onOpen={(item: RoadmapItem) => setSelectedId(item.id)} />
      )}

      <RoadmapDetailSheet
        item={selected}
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        onEdit={(item) => {
          setSelectedId(null);
          setEditItem(item);
        }}
      />

      <RoadmapFormDialog open={newOpen} onClose={() => setNewOpen(false)} />
      <RoadmapFormDialog
        open={editItem !== undefined}
        onClose={() => setEditItem(undefined)}
        item={editItem}
      />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 rounded border border-input bg-transparent px-2 text-sm text-foreground outline-none transition-colors focus-visible:border-ring"
    >
      {children}
    </select>
  );
}

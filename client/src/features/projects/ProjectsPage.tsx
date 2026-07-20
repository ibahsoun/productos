import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FileUp, FolderKanban, LayoutGrid, Plus, Search, Table2 } from 'lucide-react';
import type { Priority, ProjectStatus } from '@productos/shared';
import { PRIORITIES, PROJECT_STATUSES } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { ViewToggle } from '@/components/ViewToggle';
import { useProjects } from '@/features/projects/api/useProjects';
import { useTeamMembers } from '@/features/team/api/useTeam';
import { ProjectCard, ProjectCardSkeleton } from './components/ProjectCard';
import { ProjectsTable } from './components/ProjectsTable';
import { ProjectFormDialog } from './components/ProjectFormDialog';
import { ImportProjectDialog } from './components/ImportProjectDialog';
import { humanize } from './lib/labels';

type View = 'grid' | 'table';

export function ProjectsPage() {
  const projects = useProjects();
  const team = useTeamMembers();

  const [view, setView] = useState<View>('grid');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [priority, setPriority] = useState<string>('all');
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // The sidebar's global "New Project" button navigates here with this signal.
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if ((location.state as { openNewProject?: boolean } | null)?.openNewProject) {
      setNewOpen(true);
      navigate(location.pathname, { replace: true, state: null }); // clear so it won't reopen
    }
  }, [location.state, location.pathname, navigate]);

  const memberName = useMemo(() => {
    const map = new Map((team.data ?? []).map((m) => [m.id, m.name]));
    return (id: string) => map.get(id) ?? 'Unknown';
  }, [team.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (projects.data ?? []).filter(
      (p) =>
        (status === 'all' || p.status === status) &&
        (priority === 'all' || p.priority === priority) &&
        (q === '' || p.name.toLowerCase().includes(q)),
    );
  }, [projects.data, search, status, priority]);

  const loading = projects.isLoading;
  const hasFilters = search.trim() !== '' || status !== 'all' || priority !== 'all';

  const clearFilters = () => {
    setSearch('');
    setStatus('all');
    setPriority('all');
  };

  const empty = (
    <EmptyState
      icon={FolderKanban}
      title="No projects found"
      description={hasFilters ? 'Try adjusting your search or filters.' : 'Create your first project to get started.'}
      action={
        hasFilters ? (
          <Button variant="secondary" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        ) : (
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus /> New Project
          </Button>
        )
      }
    />
  );

  return (
    <div className="mx-auto max-w-7xl animate-section space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Projects</h1>
          <p className="mt-1 text-muted-foreground">Track delivery across your workspace.</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewToggle
            value={view}
            onChange={setView}
            options={[
              { value: 'grid', icon: LayoutGrid, label: 'Card view' },
              { value: 'table', icon: Table2, label: 'Table view' },
            ]}
          />
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <FileUp /> Import .md
          </Button>
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus /> New Project
          </Button>
        </div>
      </header>

      {/* Filters + search (shared across both views) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative sm:max-w-xs sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
            className="pl-9"
          />
        </div>
        <FilterSelect label="Filter by status" value={status} onChange={setStatus}>
          <option value="all">All statuses</option>
          {PROJECT_STATUSES.map((s: ProjectStatus) => (
            <option key={s} value={s}>
              {humanize(s)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by priority" value={priority} onChange={setPriority}>
          <option value="all">All priorities</option>
          {PRIORITIES.map((p: Priority) => (
            <option key={p} value={p}>
              {humanize(p)}
            </option>
          ))}
        </FilterSelect>
      </div>

      {projects.isError ? (
        <ErrorState title="Couldn’t load projects" onRetry={() => projects.refetch()} />
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProjectCardSkeleton key={i} />
          ))}
        </div>
      ) : view === 'grid' ? (
        filtered.length === 0 ? (
          empty
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} memberName={memberName} />
            ))}
          </div>
        )
      ) : (
        <ProjectsTable projects={filtered} memberName={memberName} emptyState={empty} />
      )}

      <ProjectFormDialog open={newOpen} onClose={() => setNewOpen(false)} />
      <ImportProjectDialog open={importOpen} onClose={() => setImportOpen(false)} />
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

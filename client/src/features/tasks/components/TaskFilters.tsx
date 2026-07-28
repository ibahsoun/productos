import { type ReactNode } from 'react';
import { Search } from 'lucide-react';
import type { Priority, Project, TeamMember } from '@productos/shared';
import { PRIORITIES } from '@productos/shared';
import { Input } from '@/components/ui/input';
import { useCurrentMember } from '@/features/team/api/useTeam';
import { humanize } from '../lib/labels';

export interface TaskFilterState {
  search: string;
  projectId: string;
  assigneeId: string;
  priority: string;
  label: string;
}

export const EMPTY_TASK_FILTERS: TaskFilterState = {
  search: '',
  projectId: 'all',
  assigneeId: 'all',
  priority: 'all',
  label: 'all',
};

interface TaskFiltersProps {
  value: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
  projects: Project[];
  members: TeamMember[];
  labels: string[];
}

/**
 * Page-level shared filter bar (project / assignee / priority / label + search).
 * State lives in TasksPage and feeds every view. Follows the Projects filter
 * precedent (same FilterSelect markup / tokens).
 */
export function TaskFilters({ value, onChange, projects, members, labels }: TaskFiltersProps) {
  const set = (patch: Partial<TaskFilterState>) => onChange({ ...value, ...patch });
  const currentMember = useCurrentMember();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative sm:max-w-xs sm:flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value.search}
          onChange={(e) => set({ search: e.target.value })}
          placeholder="Search tasks…"
          className="pl-9"
        />
      </div>

      <FilterSelect
        label="Filter by project"
        value={value.projectId}
        onChange={(projectId) => set({ projectId })}
      >
        <option value="all">All projects</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </FilterSelect>

      <FilterSelect
        label="Filter by assignee"
        value={value.assigneeId}
        onChange={(assigneeId) => set({ assigneeId })}
      >
        <option value="all">All assignees</option>
        {currentMember && <option value={currentMember.id}>Assigned to me</option>}
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </FilterSelect>

      <FilterSelect
        label="Filter by priority"
        value={value.priority}
        onChange={(priority) => set({ priority })}
      >
        <option value="all">All priorities</option>
        {PRIORITIES.map((p: Priority) => (
          <option key={p} value={p}>
            {humanize(p)}
          </option>
        ))}
      </FilterSelect>

      <FilterSelect
        label="Filter by label"
        value={value.label}
        onChange={(label) => set({ label })}
      >
        <option value="all">All labels</option>
        {labels.map((l) => (
          <option key={l} value={l}>
            {l}
          </option>
        ))}
      </FilterSelect>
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

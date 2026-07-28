import { useMemo, useState } from 'react';
import { CalendarDays, KanbanSquare, ListChecks, Plus, Rows3 } from 'lucide-react';
import type { Task } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { ViewToggle } from '@/components/ViewToggle';
import { useTasks } from '@/features/tasks/api/useTasks';
import { useProjects } from '@/features/projects/api/useProjects';
import { useAssignableMembers, useTeamMembers } from '@/features/team/api/useTeam';
import { TaskFilters, EMPTY_TASK_FILTERS } from './components/TaskFilters';
import { TaskListView } from './components/TaskListView';
import { KanbanBoard } from './components/KanbanBoard';
import { CalendarView } from './components/CalendarView';
import { TaskDetailSheet } from './components/TaskDetailSheet';
import { NewTaskDialog } from './components/NewTaskDialog';

type View = 'kanban' | 'list' | 'calendar';

export function TasksPage() {
  const tasks = useTasks();
  const projects = useProjects();
  const team = useTeamMembers();
  // Team directory plus "me" — so you can always assign a task to yourself and see
  // your name on it, even when your account isn't in the (mock) directory.
  const members = useAssignableMembers();

  // Default to the Kanban board when opening Tasks.
  const [view, setView] = useState<View>('kanban');
  const [filters, setFilters] = useState(EMPTY_TASK_FILTERS);
  const [newOpen, setNewOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const projectName = useMemo(() => {
    const map = new Map((projects.data ?? []).map((p) => [p.id, p.name]));
    return (id: string) => map.get(id) ?? 'Unknown project';
  }, [projects.data]);

  const memberName = useMemo(() => {
    const map = new Map(members.map((m) => [m.id, m.name]));
    return (id: string) => map.get(id) ?? 'Unassigned';
  }, [members]);

  const labelOptions = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks.data ?? []) for (const l of t.labels) set.add(l);
    return [...set].sort();
  }, [tasks.data]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return (tasks.data ?? []).filter(
      (t) =>
        (filters.projectId === 'all' || t.projectId === filters.projectId) &&
        (filters.assigneeId === 'all' || t.assigneeId === filters.assigneeId) &&
        (filters.priority === 'all' || t.priority === filters.priority) &&
        (filters.label === 'all' || t.labels.includes(filters.label)) &&
        (q === '' || t.title.toLowerCase().includes(q) || t.key.toLowerCase().includes(q)),
    );
  }, [tasks.data, filters]);

  const loading = tasks.isLoading || projects.isLoading || team.isLoading;
  const hasError = tasks.isError || projects.isError || team.isError;
  const hasFilters = JSON.stringify(filters) !== JSON.stringify(EMPTY_TASK_FILTERS);

  // Resolved from the live task list so optimistic edits flow back into the sheet.
  const selectedTask = useMemo(
    () => (tasks.data ?? []).find((t) => t.id === selectedTaskId) ?? null,
    [tasks.data, selectedTaskId],
  );
  const openTask = (task: Task) => setSelectedTaskId(task.id);

  return (
    <div className="mx-auto max-w-7xl animate-section space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="mt-1 text-muted-foreground">Plan and track work across every project.</p>
        </div>
        <div className="flex items-center gap-2">
          <ViewToggle
            value={view}
            onChange={setView}
            options={[
              { value: 'kanban', icon: KanbanSquare, label: 'Kanban view' },
              { value: 'list', icon: Rows3, label: 'List view' },
              { value: 'calendar', icon: CalendarDays, label: 'Calendar view' },
            ]}
          />
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus /> New Task
          </Button>
        </div>
      </header>

      <TaskFilters
        value={filters}
        onChange={setFilters}
        projects={projects.data ?? []}
        members={members}
        labels={labelOptions}
      />

      {hasError ? (
        <ErrorState
          title="Couldn’t load tasks"
          onRetry={() => {
            tasks.refetch();
            projects.refetch();
            team.refetch();
          }}
        />
      ) : loading ? (
        <ListSkeleton />
      ) : view === 'list' ? (
        filtered.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No tasks found"
            description={hasFilters ? 'Try adjusting your search or filters.' : 'Create your first task to get started.'}
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={() => setFilters(EMPTY_TASK_FILTERS)}>
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => setNewOpen(true)}>
                  <Plus /> New task
                </Button>
              )
            }
          />
        ) : (
          <TaskListView
            tasks={filtered}
            memberName={memberName}
            projectName={projectName}
            onOpenTask={openTask}
          />
        )
      ) : view === 'kanban' ? (
        <KanbanBoard
          tasks={filtered}
          memberName={memberName}
          projectName={projectName}
          onOpenTask={openTask}
        />
      ) : (
        <CalendarView tasks={filtered} onOpenTask={openTask} />
      )}

      <NewTaskDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        projects={projects.data ?? []}
        members={members}
      />

      <TaskDetailSheet
        task={selectedTask}
        open={selectedTask !== null}
        onClose={() => setSelectedTaskId(null)}
        members={members}
        projectName={projectName}
      />
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 2 }).map((_, g) => (
        <div key={g}>
          <Skeleton className="mb-2 h-4 w-24" />
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0"
              >
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-4 flex-1" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="size-6 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

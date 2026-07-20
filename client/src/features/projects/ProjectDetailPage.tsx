import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  FileDown,
  FolderX,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { StatCard } from '@/components/StatCard';
import { Widget } from '@/components/Widget';
import { PriorityBadge, ProjectStatusBadge } from '@/components/ui/status-badge';
import { useProject, useDeleteProject } from '@/features/projects/api/useProjects';
import { useTasks } from '@/features/tasks/api/useTasks';
import { useTeamMembers } from '@/features/team/api/useTeam';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';
import { shortDate } from '@/lib/format';
import { humanize, stageLabel } from './lib/labels';
import { ProjectFormDialog } from './components/ProjectFormDialog';
import { StageStepper } from './components/StageStepper';
import { TodosTab } from './components/tabs/TodosTab';
import { FeaturesTab } from './components/tabs/FeaturesTab';
import { EnvironmentsTab } from './components/tabs/EnvironmentsTab';
import { BetaTab } from './components/tabs/BetaTab';
import { CollaboratorsTab } from './components/tabs/CollaboratorsTab';
import { CompetitorsTab } from './components/tabs/CompetitorsTab';
import { DesignThinkingTab } from './components/tabs/DesignThinkingTab';
import { FinanceTab } from './components/tabs/FinanceTab';
import { MarketingTab } from './components/tabs/MarketingTab';
import { MeetingsTab } from './components/tabs/MeetingsTab';
import { GithubTab } from './components/tabs/GithubTab';
import { NewTaskDialog } from '@/features/tasks/components/NewTaskDialog';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: project, isLoading, isError, refetch } = useProject(id ?? '');
  const tasks = useTasks({ projectId: id });
  const team = useTeamMembers();
  const deleteProject = useDeleteProject();
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [tab, setTab] = useState('overview');
  const [exporting, setExporting] = useState(false);
  const toast = useToast();

  // Download the project as project.md (for coding assistants / re-import).
  const exportMarkdown = async () => {
    setExporting(true);
    try {
      const { data } = await apiClient.get<{ filename: string; markdown: string }>(
        `/projects/${id}/export`,
      );
      const blob = new Blob([data.markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: data.filename });
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exported', data.filename);
    } catch (err) {
      toast.error('Couldn’t export project', getApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const memberName = useMemo(() => {
    const map = new Map((team.data ?? []).map((m) => [m.id, m.name]));
    return (mid?: string) => (mid ? (map.get(mid) ?? 'Unassigned') : 'Unassigned');
  }, [team.data]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <ErrorState title="Couldn’t load this project" onRetry={() => refetch()} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description={`No project matches “${id}”. It may have been removed.`}
        />
        <div className="mt-4 flex justify-center">
          <Button asChild variant="secondary" size="sm">
            <Link to="/projects">
              <ArrowLeft /> Back to projects
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const projectTasks = tasks.data ?? [];

  return (
    <div className="mx-auto max-w-7xl animate-section space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Projects
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight">{project.name}</h1>
            <ProjectStatusBadge status={project.status} />
            <PriorityBadge priority={project.priority} />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="sm" onClick={exportMarkdown} disabled={exporting}>
              <FileDown /> {exporting ? 'Exporting…' : 'Export .md'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil /> Edit
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2 /> Delete
            </Button>
          </div>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">{project.description}</p>
      </header>

      <StageStepper project={project} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Completion" value={`${project.progress}%`} icon={ListChecks} />
        <StatCard label="Tasks" value={String(projectTasks.length)} icon={ListChecks} />
        <StatCard label="Team" value={String(project.memberIds.length)} icon={Users} />
        <StatCard label="Due" value={shortDate(project.dueDate)} icon={CalendarClock} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="todos">Todos</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="environments">Environments</TabsTrigger>
          <TabsTrigger value="beta">Testing & Releases</TabsTrigger>
          <TabsTrigger value="competitors">Competitors</TabsTrigger>
          <TabsTrigger value="marketing">Marketing</TabsTrigger>
          <TabsTrigger value="meetings">Meetings</TabsTrigger>
          <TabsTrigger value="finance">Finance</TabsTrigger>
          <TabsTrigger value="collaborators">Collaborators</TabsTrigger>
          <TabsTrigger value="design-thinking">Design Thinking</TabsTrigger>
          <TabsTrigger value="github">GitHub</TabsTrigger>
        </TabsList>

        <TabsContent value="todos" className="pt-4">
          <TodosTab project={project} />
        </TabsContent>
        <TabsContent value="features" className="pt-4">
          <FeaturesTab project={project} />
        </TabsContent>
        <TabsContent value="environments" className="pt-4">
          <EnvironmentsTab project={project} />
        </TabsContent>
        <TabsContent value="beta" className="pt-4">
          <BetaTab project={project} />
        </TabsContent>
        <TabsContent value="competitors" className="pt-4">
          <CompetitorsTab project={project} />
        </TabsContent>
        <TabsContent value="marketing" className="pt-4">
          <MarketingTab project={project} />
        </TabsContent>
        <TabsContent value="meetings" className="pt-4">
          <MeetingsTab project={project} />
        </TabsContent>
        <TabsContent value="finance" className="pt-4">
          <FinanceTab project={project} />
        </TabsContent>
        <TabsContent value="collaborators" className="pt-4">
          <CollaboratorsTab project={project} />
        </TabsContent>
        <TabsContent value="design-thinking" className="pt-4">
          <DesignThinkingTab project={project} />
        </TabsContent>
        <TabsContent value="github" className="pt-4">
          <GithubTab project={project} />
        </TabsContent>

        <TabsContent value="overview" className="pt-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Tasks */}
        <div className="lg:col-span-2">
          <Widget
            title="Tasks"
            icon={ListChecks}
            error={tasks.isError}
            onRetry={() => tasks.refetch()}
            action={
              <Button variant="secondary" size="sm" onClick={() => setNewTaskOpen(true)}>
                <Plus /> New task
              </Button>
            }
          >
            {tasks.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : projectTasks.length === 0 ? (
              <EmptyState
                icon={ListChecks}
                title="No tasks yet"
                action={
                  <Button size="sm" onClick={() => setNewTaskOpen(true)}>
                    <Plus /> New task
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {projectTasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-2.5">
                    <span className="w-16 shrink-0 font-mono text-[11px] text-muted-foreground">
                      {task.key}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-sm font-medium">{task.title}</p>
                    <Badge variant="secondary" className="hidden sm:inline-flex">
                      {humanize(task.status)}
                    </Badge>
                    <PriorityBadge priority={task.priority} />
                    <Avatar name={memberName(task.assigneeId)} className="size-6 text-[10px]" />
                  </li>
                ))}
              </ul>
            )}
          </Widget>
        </div>

        {/* Details + team */}
        <div className="space-y-4">
          <Widget title="Details">
            <dl className="space-y-3 text-sm">
              <Detail label="Completion">
                <div className="flex items-center gap-2">
                  <Progress value={project.progress} className="w-24" />
                  <span className="tabular-nums text-xs text-muted-foreground">
                    {project.progress}%
                  </span>
                </div>
              </Detail>
              <Detail label="Stage">{stageLabel(project.stage, project.releaseVersion)}</Detail>
              <Detail label="Status">
                <ProjectStatusBadge status={project.status} />
              </Detail>
              <Detail label="Priority">
                <PriorityBadge priority={project.priority} />
              </Detail>
              <Detail label="Lead">{memberName(project.leadId)}</Detail>
              <Detail label="Start">{shortDate(project.startDate)}</Detail>
              <Detail label="Due">{shortDate(project.dueDate)}</Detail>
            </dl>
          </Widget>

          <Widget title="Team" icon={Users}>
            {project.memberIds.length === 0 ? (
              <EmptyState title="No members" />
            ) : (
              <ul className="space-y-3">
                {project.memberIds.map((mid) => (
                  <li key={mid} className="flex items-center gap-3">
                    <Avatar name={memberName(mid)} className="size-8" />
                    <span className="truncate text-sm font-medium">{memberName(mid)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Widget>
        </div>
      </div>
        </TabsContent>
      </Tabs>

      <NewTaskDialog
        open={newTaskOpen}
        onClose={() => setNewTaskOpen(false)}
        projects={[project]}
        members={team.data ?? []}
        defaultProjectId={project.id}
      />
      <ProjectFormDialog open={editOpen} onClose={() => setEditOpen(false)} project={project} />
      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          deleteProject.mutate(project.id, { onSuccess: () => navigate('/projects') });
        }}
        title="Delete project?"
        description={`“${project.name}” and its tasks will be permanently removed.`}
        confirmLabel="Delete project"
        destructive
      />
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

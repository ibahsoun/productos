import { useNavigate } from 'react-router-dom';
import { parseISO } from 'date-fns';
import type { Project } from '@productos/shared';
import { DataTable, type Column } from '@/components/DataTable';
import { Progress } from '@/components/ui/progress';
import { PriorityBadge, ProjectStatusBadge } from '@/components/ui/status-badge';
import { AvatarStack } from '@/components/AvatarStack';
import { shortDate } from '@/lib/format';
import { PRIORITY_ORDER, PROJECT_STATUS_ORDER } from '../lib/labels';

interface ProjectsTableProps {
  projects: Project[];
  memberName: (id: string) => string;
  emptyState?: React.ReactNode;
}

export function ProjectsTable({ projects, memberName, emptyState }: ProjectsTableProps) {
  const navigate = useNavigate();

  const columns: Column<Project>[] = [
    {
      key: 'name',
      header: 'Project',
      sortValue: (p) => p.name.toLowerCase(),
      cell: (p) => <span className="font-medium">{p.name}</span>,
    },
    {
      key: 'priority',
      header: 'Priority',
      sortValue: (p) => PRIORITY_ORDER[p.priority],
      cell: (p) => <PriorityBadge priority={p.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (p) => PROJECT_STATUS_ORDER[p.status],
      cell: (p) => <ProjectStatusBadge status={p.status} />,
    },
    {
      key: 'due',
      header: 'Due',
      sortValue: (p) => parseISO(p.dueDate).getTime(),
      className: 'hidden lg:table-cell',
      cell: (p) => (
        <span className="font-mono text-[11px] text-muted-foreground">{shortDate(p.dueDate)}</span>
      ),
    },
    {
      key: 'completion',
      header: 'Completion',
      sortValue: (p) => p.progress,
      className: 'hidden sm:table-cell',
      cell: (p) => (
        <div className="flex items-center gap-2">
          <Progress value={p.progress} className="w-24" />
          <span className="tabular-nums text-xs text-muted-foreground">{p.progress}%</span>
        </div>
      ),
    },
    {
      key: 'team',
      header: 'Team',
      className: 'hidden xl:table-cell',
      cell: (p) => <AvatarStack names={p.memberIds.map(memberName)} max={3} size="size-6" />,
    },
  ];

  return (
    <DataTable
      data={projects}
      columns={columns}
      getRowId={(p) => p.id}
      onRowClick={(p) => navigate(`/projects/${p.id}`)}
      initialSort={{ key: 'name', dir: 'asc' }}
      emptyState={emptyState}
    />
  );
}

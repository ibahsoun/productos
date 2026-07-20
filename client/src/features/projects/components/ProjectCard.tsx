import { useNavigate } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import type { Project } from '@productos/shared';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { PriorityBadge, ProjectStatusBadge } from '@/components/ui/status-badge';
import { AvatarStack } from '@/components/AvatarStack';
import { shortDate } from '@/lib/format';

interface ProjectCardProps {
  project: Project;
  memberName: (id: string) => string;
}

export function ProjectCard({ project, memberName }: ProjectCardProps) {
  const navigate = useNavigate();
  const go = () => navigate(`/projects/${project.id}`);

  return (
    <Card
      role="link"
      tabIndex={0}
      onClick={go}
      onKeyDown={(e) => {
        if (e.key === 'Enter') go();
      }}
      className="flex h-full cursor-pointer flex-col p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between gap-2">
        <ProjectStatusBadge status={project.status} />
        <PriorityBadge priority={project.priority} />
      </div>

      <h3 className="mt-3 text-lg font-semibold leading-tight">{project.name}</h3>

      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{project.description}</p>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Completion</span>
          <span className="font-medium tabular-nums">{project.progress}%</span>
        </div>
        <Progress value={project.progress} />
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        {project.memberIds.length > 0 ? (
          <AvatarStack names={project.memberIds.map(memberName)} />
        ) : (
          <span className="text-xs text-muted-foreground">No members</span>
        )}
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <CalendarClock className="size-3.5" />
          {shortDate(project.dueDate)}
        </span>
      </div>
    </Card>
  );
}

export function ProjectCardSkeleton() {
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-5 w-40" />
      <Skeleton className="mt-2 h-3 w-24" />
      <Skeleton className="mt-3 h-4 w-full" />
      <Skeleton className="mt-4 h-2 w-full rounded-full" />
      <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
        <Skeleton className="h-7 w-20 rounded-full" />
        <Skeleton className="h-4 w-12" />
      </div>
    </Card>
  );
}

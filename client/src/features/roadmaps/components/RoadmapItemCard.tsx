import { CalendarClock } from 'lucide-react';
import type { RoadmapItem } from '@productos/shared';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { RoadmapStatusBadge } from '@/components/ui/status-badge';
import { Skeleton } from '@/components/ui/skeleton';
import { shortDate } from '@/lib/format';

interface RoadmapItemCardProps {
  item: RoadmapItem;
  onOpen: (item: RoadmapItem) => void;
}

/** A milestone card on the timeline: feature, status, progress, release date. */
export function RoadmapItemCard({ item, onOpen }: RoadmapItemCardProps) {
  const open = () => onOpen(item);
  return (
    <Card
      role="button"
      tabIndex={0}
      aria-label={`Open ${item.title}`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      className="cursor-pointer rounded-md p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{item.title}</h3>
        <RoadmapStatusBadge status={item.status} />
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">Progress</span>
          <span className="font-medium tabular-nums">{item.progress}%</span>
        </div>
        <Progress value={item.progress} />
      </div>

      <div className="mt-3 flex items-center gap-1 font-mono text-[11px] tabular-nums text-muted-foreground">
        <CalendarClock className="size-3.5" />
        <span>Release {shortDate(item.endDate)}</span>
      </div>
    </Card>
  );
}

export function RoadmapItemCardSkeleton() {
  return (
    <Card className="rounded-md p-3.5">
      <div className="flex items-start justify-between gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="mt-2 h-3 w-20" />
      <Skeleton className="mt-4 h-2 w-full rounded-full" />
      <Skeleton className="mt-3 h-3 w-24" />
    </Card>
  );
}

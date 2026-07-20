import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CountUp } from '@/components/CountUp';

export interface StatTrend {
  label: string;
  /** true → success/green, false → destructive/red, undefined → neutral. */
  positive?: boolean;
}

interface StatCardProps {
  label: string;
  /** Pre-formatted display value. Used when `count` is not provided. */
  value?: string;
  /** Numeric value → renders an animated count-up (mount + on change). Takes precedence over `value`. */
  count?: number;
  /** Formats the count-up number (e.g. currency). Defaults to `toLocaleString`. */
  format?: (n: number) => string;
  icon: LucideIcon;
  trend?: StatTrend;
  /** Highlight (e.g. revenue) with a subtle primary tint + ring. */
  accent?: boolean;
}

/** Reusable KPI/stat card: label, big number, trend, icon. */
export function StatCard({ label, value, count, format, icon: Icon, trend, accent }: StatCardProps) {
  const trendColor =
    trend?.positive === undefined
      ? 'text-muted-foreground'
      : trend.positive
        ? 'text-success'
        : 'text-destructive';

  return (
    <Card
      className={cn(
        'p-4',
        accent && 'bg-primary/5 ring-1 ring-primary/20',
      )}
    >
      <div className="flex items-start justify-between">
        <span className="flex size-9 items-center justify-center rounded-md bg-accent text-muted-foreground [&_svg]:size-[18px]">
          <Icon />
        </span>
        {trend && (
          <span className={cn('flex items-center gap-0.5 text-xs font-medium', trendColor)}>
            {trend.positive === undefined ? null : trend.positive ? (
              <ArrowUpRight className="size-3.5" />
            ) : (
              <ArrowDownRight className="size-3.5" />
            )}
            {trend.label}
          </span>
        )}
      </div>
      <p className="mt-4 font-label text-[11px] uppercase tracking-[0.02em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-display text-2xl font-bold tracking-tight tabular-nums">
        {count !== undefined ? <CountUp value={count} format={format} /> : value}
      </p>
    </Card>
  );
}

export function StatCardSkeleton() {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <Skeleton className="size-9 rounded-md" />
        <Skeleton className="h-4 w-10" />
      </div>
      <Skeleton className="mt-4 h-3 w-20" />
      <Skeleton className="mt-2 h-7 w-16" />
    </Card>
  );
}

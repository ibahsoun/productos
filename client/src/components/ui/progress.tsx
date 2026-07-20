import { cn } from '@/lib/utils';

interface ProgressProps {
  /** 0–100 (clamped). */
  value: number;
  className?: string;
  indicatorClassName?: string;
  /** Optional explicit indicator color (e.g. a token var()); defaults to --primary. */
  color?: string;
}

/** Slim progress bar. Track = --muted, indicator = --primary (DESIGN.md). */
export function Progress({ value, className, indicatorClassName, color }: ProgressProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className={cn('h-full rounded-full bg-primary transition-[width] duration-500', indicatorClassName)}
        style={{ width: `${v}%`, backgroundColor: color }}
      />
    </div>
  );
}

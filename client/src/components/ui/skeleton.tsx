import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

/** Loading placeholder. Uses --muted so it themes in light + dark (DESIGN.md). */
export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={cn('animate-pulse rounded-md bg-muted', className)} style={style} aria-hidden />
  );
}

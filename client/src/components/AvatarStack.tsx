import { Avatar } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface AvatarStackProps {
  names: string[];
  /** Max avatars shown before collapsing into "+N". */
  max?: number;
  /** Tailwind size class for each avatar (default size-7). */
  size?: string;
  className?: string;
}

/** Overlapping member avatars with a "+N" overflow chip. Reused by Projects, etc. */
export function AvatarStack({ names, max = 4, size = 'size-7', className }: AvatarStackProps) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;

  return (
    <div className={cn('flex -space-x-2', className)}>
      {shown.map((name, i) => (
        <Avatar key={`${name}-${i}`} name={name} className={cn(size, 'ring-2 ring-card')} />
      ))}
      {extra > 0 && (
        <span
          className={cn(
            size,
            'inline-flex items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground ring-2 ring-card',
          )}
        >
          +{extra}
        </span>
      )}
    </div>
  );
}

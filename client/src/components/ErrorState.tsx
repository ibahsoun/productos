import { AlertTriangle, RefreshCw, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorStateProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  /** Retry handler — wire to a React Query `refetch`. Hides the button when omitted. */
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/**
 * On-brand error state for data-driven views: icon + message + a retry action.
 * Mirrors EmptyState's dashed container, tinted with the destructive token (DESIGN.md §2).
 */
export function ErrorState({
  icon: Icon = AlertTriangle,
  title = 'Couldn’t load this',
  description = 'Something went wrong while fetching data. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-destructive/40 bg-destructive/5 px-6 py-10 text-center',
        className,
      )}
    >
      <Icon className="size-6 text-destructive" />
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
          <RefreshCw /> {retryLabel}
        </Button>
      )}
    </div>
  );
}

import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ErrorState } from '@/components/ErrorState';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface WidgetProps {
  title: string;
  icon?: LucideIcon;
  /** Trailing header slot (link, toggle, count). */
  action?: ReactNode;
  className?: string;
  /** Apply the AI-glow treatment (DESIGN.md §6) for AI surfaces. */
  ai?: boolean;
  /** When true, the body shows a retry-able error state instead of `children`. */
  error?: boolean;
  onRetry?: () => void;
  children: ReactNode;
}

/** Reusable widget/panel shell: titled card with an optional header action. */
export function Widget({ title, icon: Icon, action, className, ai, error, onRetry, children }: WidgetProps) {
  return (
    <Card className={cn('relative flex flex-col overflow-hidden', className)}>
      {ai && (
        <div className="pointer-events-none absolute inset-0 bg-ai-glow opacity-70" aria-hidden />
      )}
      <CardHeader className="relative flex-row items-center justify-between gap-2 space-y-0 p-5 pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          {Icon && <Icon className="size-4 text-muted-foreground" />}
          {title}
        </CardTitle>
        {!error && action}
      </CardHeader>
      <CardContent className="relative flex-1 p-5 pt-0">
        {error ? <ErrorState onRetry={onRetry} className="border-0 bg-transparent py-6" /> : children}
      </CardContent>
    </Card>
  );
}

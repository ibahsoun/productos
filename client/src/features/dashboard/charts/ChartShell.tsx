import type { ReactNode } from 'react';
import { LineChart } from 'lucide-react';
import { Widget } from '@/components/Widget';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';

interface ChartShellProps {
  title: string;
  legend?: ReactNode;
  loading: boolean;
  empty: boolean;
  /** When true, the body shows a retry-able error state. */
  error?: boolean;
  onRetry?: () => void;
  height?: number;
  className?: string;
  children: ReactNode;
}

/** Chart panel with consistent loading skeleton + empty + error states. */
export function ChartShell({
  title,
  legend,
  loading,
  empty,
  error,
  onRetry,
  height = 260,
  className,
  children,
}: ChartShellProps) {
  return (
    <Widget title={title} action={!loading && !empty && !error ? legend : undefined} className={className}>
      {error ? (
        <div className="flex items-center" style={{ height }}>
          <ErrorState onRetry={onRetry} className="w-full border-0 bg-transparent" />
        </div>
      ) : loading ? (
        <Skeleton style={{ height }} className="w-full" />
      ) : empty ? (
        <div className="flex items-center" style={{ height }}>
          <EmptyState
            icon={LineChart}
            title="No data yet"
            description="This chart will populate as activity comes in."
            className="w-full"
          />
        </div>
      ) : (
        <div style={{ height }}>{children}</div>
      )}
    </Widget>
  );
}

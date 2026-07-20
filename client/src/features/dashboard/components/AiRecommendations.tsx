import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { Widget } from '@/components/Widget';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { useAiSignals } from '../api/useDashboard';
import { formatCurrency } from '../lib/dashboard-data';

interface Insight {
  id: string;
  icon: LucideIcon;
  title: string;
  message: string;
  tone: string; // CSS color token
}

/** AI surface: insights derived from live workspace signals (DESIGN.md §6 glow). */
export function AiRecommendations() {
  const signals = useAiSignals();
  const loading = signals.isLoading;

  const insights = useMemo<Insight[]>(() => {
    const data = signals.data;
    if (!data) return [];
    const out: Insight[] = [];

    if (data.weakestProject) {
      out.push({
        id: 'optimize',
        icon: TrendingUp,
        title: `Unblock ${data.weakestProject.name}`,
        message: `Progress is at ${data.weakestProject.progress}%. Consider reallocating resources to move it forward.`,
        tone: 'var(--primary)',
      });
    }

    if (data.criticalOpenBugs > 0) {
      out.push({
        id: 'bugs',
        icon: AlertTriangle,
        title: 'Bug alert',
        message: `${data.criticalOpenBugs} critical bug${data.criticalOpenBugs > 1 ? 's' : ''} still open.`,
        tone: 'var(--severity-critical)',
      });
    }

    if (data.totalMrr > 0) {
      out.push({
        id: 'revenue',
        icon: Wallet,
        title: 'Revenue growth',
        message: `${formatCurrency(data.totalMrr)} MRR across ${data.customerCount} active customers — upsell potential.`,
        tone: 'var(--success)',
      });
    }

    return out.slice(0, 3);
  }, [signals.data]);

  return (
    <Widget
      title="AI Recommendations"
      icon={Sparkles}
      ai
      error={signals.isError}
      onRetry={() => signals.refetch()}
    >
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : insights.length === 0 ? (
        <EmptyState icon={Sparkles} title="No recommendations yet" />
      ) : (
        <div className="space-y-3">
          {insights.map((insight) => (
            <button
              key={insight.id}
              type="button"
              className="group flex w-full items-start gap-3 rounded-md border border-border bg-card/60 p-3 text-left transition-colors hover:bg-accent"
            >
              <span
                className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md [&_svg]:size-4"
                style={{ color: insight.tone, backgroundColor: `color-mix(in srgb, ${insight.tone} 14%, transparent)` }}
              >
                <insight.icon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-semibold">
                  {insight.title}
                  <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{insight.message}</span>
              </span>
            </button>
          ))}
          <Button variant="secondary" className="w-full">
            <Sparkles /> Generate daily report
          </Button>
        </div>
      )}
    </Widget>
  );
}

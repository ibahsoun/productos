import {
  Bug,
  CheckCircle2,
  CircleDollarSign,
  FolderKanban,
  ListTodo,
  Loader,
  type LucideIcon,
} from 'lucide-react';
import { StatCard, StatCardSkeleton, type StatTrend } from '@/components/StatCard';
import { ErrorState } from '@/components/ErrorState';
import { useDashboardStats, type DashboardStats } from '../api/useDashboard';
import { formatCurrency } from '../lib/dashboard-data';

interface KpiDef {
  key: keyof DashboardStats;
  label: string;
  icon: LucideIcon;
  format?: (value: number) => string;
  trend: StatTrend;
  accent?: boolean;
}

const KPIS: KpiDef[] = [
  { key: 'activeProjects', label: 'Active Projects', icon: FolderKanban, trend: { label: '+4', positive: true } },
  { key: 'openTasks', label: 'Open Tasks', icon: ListTodo, trend: { label: '+6', positive: false } },
  { key: 'tasksInProgress', label: 'Tasks In Progress', icon: Loader, trend: { label: '-5%', positive: false } },
  { key: 'completedTasks', label: 'Completed Tasks', icon: CheckCircle2, trend: { label: '+28%', positive: true } },
  { key: 'openBugs', label: 'Open Bugs', icon: Bug, trend: { label: '+2', positive: false } },
  {
    key: 'monthlyRevenue',
    label: 'Monthly Revenue',
    icon: CircleDollarSign,
    format: formatCurrency,
    trend: { label: '+15%', positive: true },
    accent: true,
  },
];

export function KpiGrid() {
  const { data, isLoading, isError, refetch } = useDashboardStats();

  if (isError) {
    return <ErrorState title="Couldn’t load metrics" onRetry={() => refetch()} />;
  }

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
      {isLoading || !data
        ? KPIS.map((k) => <StatCardSkeleton key={k.key} />)
        : KPIS.map((k) => (
            <StatCard
              key={k.key}
              label={k.label}
              count={data[k.key]}
              format={k.format ?? ((n) => n.toLocaleString())}
              icon={k.icon}
              trend={k.trend}
              accent={k.accent}
            />
          ))}
    </div>
  );
}

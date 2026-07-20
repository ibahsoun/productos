import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { Activity, Bug, Task } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import type { DeadlineItem, ProgressSeries } from '../lib/dashboard-data';

export const dashboardKeys = {
  all: ['dashboard'] as const,
};

export interface DashboardStats {
  activeProjects: number;
  tasksInProgress: number;
  openTasks: number;
  completedTasks: number;
  openBugs: number;
  monthlyRevenue: number;
}

export interface AiSignals {
  weakestProject: { name: string; progress: number } | null;
  criticalOpenBugs: number;
  totalMrr: number;
  customerCount: number;
}

/** The full aggregated payload from GET /dashboard (workspace-scoped, server-computed). */
export interface DashboardData {
  stats: DashboardStats;
  charts: {
    projectProgress: ProgressSeries;
    tasksCompleted: Array<{ label: string; completed: number }>;
    revenue: Array<{ label: string; revenue: number }>;
  };
  activity: Activity[];
  latestBugs: Bug[];
  priorityTasks: Task[];
  upcomingDeadlines: DeadlineItem[];
  aiSignals: AiSignals;
}

async function fetchDashboard(): Promise<DashboardData> {
  const { data } = await apiClient.get<DashboardData>('/dashboard');
  return data;
}

/**
 * One request feeds the whole dashboard: every widget hook below uses the SAME query
 * key with a different `select`, so React Query fetches `/dashboard` once and each hook
 * receives just its slice. A page reload re-fetches → the KPIs reflect live DB state.
 */
function useDashboardSlice<T>(select: (data: DashboardData) => T): UseQueryResult<T> {
  return useQuery({ queryKey: dashboardKeys.all, queryFn: fetchDashboard, select });
}

export const useDashboardStats = () => useDashboardSlice((d) => d.stats);
export const useActivity = () => useDashboardSlice((d) => d.activity);
export const useLatestBugs = () => useDashboardSlice((d) => d.latestBugs);
export const usePriorityTasks = () => useDashboardSlice((d) => d.priorityTasks);
export const useUpcomingDeadlines = () => useDashboardSlice((d) => d.upcomingDeadlines);
export const useProjectProgressSeries = () => useDashboardSlice((d) => d.charts.projectProgress);
export const useTasksCompletedSeries = () => useDashboardSlice((d) => d.charts.tasksCompleted);
export const useRevenueSeries = () => useDashboardSlice((d) => d.charts.revenue);
export const useAiSignals = () => useDashboardSlice((d) => d.aiSignals);

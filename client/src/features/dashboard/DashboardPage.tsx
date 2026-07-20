import { Calendar, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KpiGrid } from './components/KpiGrid';
import { ProjectProgressChart } from './charts/ProjectProgressChart';
import { TasksCompletedChart } from './charts/TasksCompletedChart';
import { RevenueChart } from './charts/RevenueChart';
import { UpcomingDeadlines } from './components/UpcomingDeadlines';
import { RecentActivity } from './components/RecentActivity';
import { LatestBugs } from './components/LatestBugs';
import { AiRecommendations } from './components/AiRecommendations';
import { PriorityTasks } from './components/PriorityTasks';

/** Executive dashboard — KPIs, charts, and widget grid, all from the mock hooks. */
export function DashboardPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex animate-section flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Intelligent overview of your workspace.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm">
            <Calendar /> Last 30 days
          </Button>
          <Button size="sm">
            <Download /> Export report
          </Button>
        </div>
      </header>

      {/* KPI cards */}
      <div className="animate-section" style={{ animationDelay: '60ms' }}>
        <KpiGrid />
      </div>

      {/* Primary chart + AI recommendations */}
      <div className="grid animate-section grid-cols-1 gap-4 lg:grid-cols-3" style={{ animationDelay: '120ms' }}>
        <div className="lg:col-span-2">
          <ProjectProgressChart />
        </div>
        <AiRecommendations />
      </div>

      {/* Secondary charts */}
      <div className="grid animate-section grid-cols-1 gap-4 lg:grid-cols-2" style={{ animationDelay: '180ms' }}>
        <TasksCompletedChart />
        <RevenueChart />
      </div>

      {/* Widget grid */}
      <div
        className="grid animate-section grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        style={{ animationDelay: '240ms' }}
      >
        <UpcomingDeadlines />
        <RecentActivity />
        <LatestBugs />
        <PriorityTasks />
      </div>
    </div>
  );
}

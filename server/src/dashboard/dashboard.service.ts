import { Injectable } from '@nestjs/common';
import type {
  Bug as PrismaBug,
  Task as PrismaTask,
  Activity as PrismaActivity,
} from '@prisma/client';
import type { Activity, Bug, Task } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';

/**
 * The dataset's reference "now". The seed anchors all timestamps around 2024-07-15, so
 * the dashboard's time-bucketed series are anchored here too (NOT real time) — otherwise
 * every chart would be empty for 2024 data.
 */
const REFERENCE_NOW = new Date(Date.UTC(2024, 6, 15, 9, 0, 0));
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface MonthBucket {
  label: string;
  start: number;
  end: number;
}

/** The last `n` calendar months (UTC) ending at the reference month. */
function lastMonths(n: number): MonthBucket[] {
  const refY = REFERENCE_NOW.getUTCFullYear();
  const refM = REFERENCE_NOW.getUTCMonth();
  const buckets: MonthBucket[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const start = Date.UTC(refY, refM - i, 1);
    const end = Date.UTC(refY, refM - i + 1, 1);
    buckets.push({ label: MONTHS_SHORT[new Date(start).getUTCMonth()], start, end });
  }
  return buckets;
}

const PRIORITY_ORDER: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };

export interface DashboardStats {
  activeProjects: number;
  tasksInProgress: number;
  openTasks: number;
  completedTasks: number;
  openBugs: number;
  monthlyRevenue: number;
}

export interface ProgressSeries {
  data: Array<Record<string, number | string>>;
  keys: string[];
}

export interface DeadlineItem {
  id: string;
  label: string;
  kind: 'Project' | 'Roadmap';
  date: string;
}

export interface AiSignals {
  weakestProject: { name: string; progress: number } | null;
  criticalOpenBugs: number;
  totalMrr: number;
  customerCount: number;
}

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

/**
 * Aggregates everything the Dashboard renders, scoped to the caller's workspace. Queries
 * the underlying tables DIRECTLY via Prisma — including bugs/customers, which have no
 * feature module of their own yet, so the dashboard is still fully live.
 */
@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(workspaceId: string): Promise<DashboardData> {
    const where = { workspaceId };

    // One scoped read per table; everything else is computed in memory.
    const [projects, tasks, bugs, customers, activities, roadmap] = await Promise.all([
      this.prisma.project.findMany({
        where,
        select: { id: true, name: true, status: true, progress: true, dueDate: true },
      }),
      this.prisma.task.findMany({ where }),
      this.prisma.bug.findMany({ where }),
      this.prisma.customer.findMany({ where, select: { mrr: true, since: true } }),
      this.prisma.activity.findMany({ where, orderBy: { createdAt: 'desc' } }),
      this.prisma.roadmapItem.findMany({ where, select: { id: true, title: true, endDate: true } }),
    ]);

    const months = lastMonths(7);

    const stats: DashboardStats = {
      activeProjects: projects.filter((p) => p.status === 'active').length,
      tasksInProgress: tasks.filter((t) => t.status === 'in_progress').length,
      openTasks: tasks.filter((t) => t.status !== 'done').length,
      completedTasks: tasks.filter((t) => t.status === 'done').length,
      openBugs: bugs.filter((b) => b.status === 'open' || b.status === 'in_progress').length,
      monthlyRevenue: customers.reduce((sum, c) => sum + c.mrr, 0),
    };

    return {
      stats,
      charts: {
        projectProgress: projectProgressSeries(projects, months),
        tasksCompleted: tasksCompletedSeries(tasks, months),
        revenue: revenueSeries(customers, months),
      },
      activity: activities.map(toActivity),
      latestBugs: [...bugs]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 5)
        .map(toBug),
      priorityTasks: priorityTasks(tasks),
      upcomingDeadlines: upcomingDeadlines(projects, roadmap),
      aiSignals: aiSignals(projects, bugs, customers),
    };
  }
}

// --- chart series (ports of the client's lib/dashboard-data computations) -----------

/** 7-month progress ramp for the top projects (by current progress) toward today's value. */
function projectProgressSeries(
  projects: Array<{ name: string; progress: number }>,
  months: MonthBucket[],
): ProgressSeries {
  const top = [...projects].sort((a, b) => b.progress - a.progress).slice(0, 3);
  const keys = top.map((p) => p.name);
  const data = months.map((m, idx) => {
    const point: Record<string, number | string> = { label: m.label };
    const ratio = months.length > 1 ? idx / (months.length - 1) : 1;
    top.forEach((p) => {
      point[p.name] = Math.round(p.progress * (0.5 + 0.5 * ratio));
    });
    return point;
  });
  return { data, keys };
}

/** Cumulative count of completed tasks per month (by updatedAt). */
function tasksCompletedSeries(
  tasks: Array<{ status: string; updatedAt: Date }>,
  months: MonthBucket[],
): Array<{ label: string; completed: number }> {
  let cumulative = 0;
  return months.map((m) => {
    cumulative += tasks.filter(
      (t) => t.status === 'done' && t.updatedAt.getTime() >= m.start && t.updatedAt.getTime() < m.end,
    ).length;
    return { label: m.label, completed: cumulative };
  });
}

/** Monthly recurring revenue = sum of MRR for customers active by that month's end. */
function revenueSeries(
  customers: Array<{ mrr: number; since: Date }>,
  months: MonthBucket[],
): Array<{ label: string; revenue: number }> {
  return months.map((m) => {
    const revenue = customers
      .filter((c) => c.since.getTime() < m.end)
      .reduce((sum, c) => sum + c.mrr, 0);
    return { label: m.label, revenue };
  });
}

// --- widget lists -------------------------------------------------------------------

/** Open urgent/high tasks, highest priority then soonest due, top 5. */
function priorityTasks(tasks: PrismaTask[]): Task[] {
  return tasks
    .filter((t) => t.status !== 'done' && (t.priority === 'urgent' || t.priority === 'high'))
    .sort((a, b) => {
      if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) {
        return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      }
      const ad = a.dueDate ? a.dueDate.getTime() : Infinity;
      const bd = b.dueDate ? b.dueDate.getTime() : Infinity;
      return ad - bd;
    })
    .slice(0, 5)
    .map(toTask);
}

/** Upcoming project due dates + roadmap end dates (after REFERENCE_NOW), soonest first. */
function upcomingDeadlines(
  projects: Array<{ id: string; name: string; dueDate: Date }>,
  roadmap: Array<{ id: string; title: string; endDate: Date }>,
  limit = 5,
): DeadlineItem[] {
  const now = REFERENCE_NOW.getTime();
  type RawDeadline = { id: string; label: string; kind: 'Project' | 'Roadmap'; date: Date };
  const items: RawDeadline[] = [
    ...projects.map((p) => ({ id: p.id, label: p.name, kind: 'Project' as const, date: p.dueDate })),
    ...roadmap.map((r) => ({ id: r.id, label: r.title, kind: 'Roadmap' as const, date: r.endDate })),
  ];
  return items
    .filter((i) => i.date.getTime() > now)
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, limit)
    .map((i) => ({ id: i.id, label: i.label, kind: i.kind, date: i.date.toISOString() }));
}

function aiSignals(
  projects: Array<{ name: string; progress: number; status: string }>,
  bugs: PrismaBug[],
  customers: Array<{ mrr: number }>,
): AiSignals {
  const active = projects.filter((p) => p.status !== 'completed');
  const weakest = [...active].sort((a, b) => a.progress - b.progress)[0];
  return {
    weakestProject: weakest ? { name: weakest.name, progress: weakest.progress } : null,
    criticalOpenBugs: bugs.filter(
      (b) => b.severity === 'critical' && (b.status === 'open' || b.status === 'in_progress'),
    ).length,
    totalMrr: customers.reduce((s, c) => s + c.mrr, 0),
    customerCount: customers.length,
  };
}

// --- serializers (→ exact @productos/shared shapes) ---------------------------------

function toActivity(a: PrismaActivity): Activity {
  return {
    id: a.id,
    type: a.type,
    actorId: a.actorId,
    summary: a.summary,
    entityType: a.entityType ?? undefined,
    entityId: a.entityId ?? undefined,
    createdAt: a.createdAt.toISOString(),
  };
}

function toBug(b: PrismaBug): Bug {
  return {
    id: b.id,
    key: b.key,
    projectId: b.projectId ?? undefined,
    title: b.title,
    description: b.description ?? undefined,
    severity: b.severity,
    status: b.status,
    priority: b.priority,
    reporterId: b.reporterId ?? undefined,
    assigneeId: b.assigneeId ?? undefined,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}

function toTask(t: PrismaTask): Task {
  return {
    id: t.id,
    key: t.key,
    projectId: t.projectId,
    title: t.title,
    description: t.description ?? undefined,
    status: t.status,
    priority: t.priority,
    assigneeId: t.assigneeId ?? undefined,
    reporterId: t.reporterId ?? undefined,
    labels: t.labels,
    estimatedHours: t.estimatedHours ?? undefined,
    loggedHours: t.loggedHours ?? undefined,
    dueDate: t.dueDate ? t.dueDate.toISOString() : undefined,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

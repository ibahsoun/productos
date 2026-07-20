import type { CSSProperties } from 'react';
import type {
  PaymentStatus,
  Priority,
  ProjectStatus,
  RoadmapStatus,
  Severity,
  TaskStatus,
} from '@productos/shared';
import { cn } from '@/lib/utils';

/**
 * Domain badges driven by the §2 CSS tokens — the single source of truth shared with
 * the styleguide's DomainColors and index.css. Maps an enum value to its token; the
 * pill markup matches the styleguide DomainBadge (same classes/tokens, no re-style).
 */

type Token = { fg: string; bg?: string };

const PRIORITY_TOKENS: Record<Priority, string> = {
  low: '--priority-low',
  medium: '--priority-medium',
  high: '--priority-high',
  urgent: '--priority-urgent',
};

const SEVERITY_TOKENS: Record<Severity, string> = {
  critical: '--severity-critical',
  high: '--severity-high',
  medium: '--severity-medium',
  low: '--severity-low',
};

const PAYMENT_TOKENS: Record<PaymentStatus, string> = {
  paid: '--payment-paid',
  pending: '--payment-pending',
  overdue: '--payment-overdue',
};

// ProjectStatus has no §2 entry; these tokens were added to index.css mirroring §2.
const PROJECT_STATUS_TOKENS: Record<ProjectStatus, Token> = {
  planning: { fg: '--project-planning-fg', bg: '--project-planning-bg' },
  active: { fg: '--project-active-fg', bg: '--project-active-bg' },
  on_hold: { fg: '--project-onhold-fg', bg: '--project-onhold-bg' },
  completed: { fg: '--project-completed-fg', bg: '--project-completed-bg' },
};

const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'planning',
  active: 'active',
  on_hold: 'on hold',
  completed: 'completed',
};

// TaskStatus has no §2 entry; these tokens were added to index.css mirroring §2.
const TASK_STATUS_TOKENS: Record<TaskStatus, Token> = {
  todo: { fg: '--task-todo-fg', bg: '--task-todo-bg' },
  in_progress: { fg: '--task-inprogress-fg', bg: '--task-inprogress-bg' },
  review: { fg: '--task-review-fg', bg: '--task-review-bg' },
  done: { fg: '--task-done-fg', bg: '--task-done-bg' },
};

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'todo',
  in_progress: 'in progress',
  review: 'review',
  done: 'done',
};

// RoadmapStatus has no §2 entry; these tokens were added to index.css mirroring §2.
const ROADMAP_STATUS_TOKENS: Record<RoadmapStatus, Token> = {
  planned: { fg: '--roadmap-planned-fg', bg: '--roadmap-planned-bg' },
  in_progress: { fg: '--roadmap-inprogress-fg', bg: '--roadmap-inprogress-bg' },
  shipped: { fg: '--roadmap-shipped-fg', bg: '--roadmap-shipped-bg' },
};

const ROADMAP_STATUS_LABELS: Record<RoadmapStatus, string> = {
  planned: 'planned',
  in_progress: 'in progress',
  shipped: 'shipped',
};

function pillStyle(fg: string, bg?: string): CSSProperties {
  return {
    color: `var(${fg})`,
    backgroundColor: bg
      ? `var(${bg})`
      : `color-mix(in srgb, var(${fg}) 16%, transparent)`,
  };
}

function Pill({ label, fg, bg }: { label: string; fg: string; bg?: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-xs font-medium uppercase tracking-[0.02em]"
      style={pillStyle(fg, bg)}
    >
      {label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Pill label={priority} fg={PRIORITY_TOKENS[priority]} />;
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const t = PROJECT_STATUS_TOKENS[status];
  return <Pill label={PROJECT_STATUS_LABELS[status]} fg={t.fg} bg={t.bg} />;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const t = TASK_STATUS_TOKENS[status];
  return <Pill label={TASK_STATUS_LABELS[status]} fg={t.fg} bg={t.bg} />;
}

export function RoadmapStatusBadge({ status }: { status: RoadmapStatus }) {
  const t = ROADMAP_STATUS_TOKENS[status];
  return <Pill label={ROADMAP_STATUS_LABELS[status]} fg={t.fg} bg={t.bg} />;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Pill label={severity} fg={SEVERITY_TOKENS[severity]} />;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Pill label={status} fg={PAYMENT_TOKENS[status]} />;
}

/** A colored status dot (severity colors are fixed per DESIGN.md §2). */
export function SeverityDot({
  severity,
  className,
}: {
  severity: Severity;
  className?: string;
}) {
  return (
    <span
      className={cn('inline-block size-2.5 shrink-0 rounded-full', className)}
      style={{ backgroundColor: `var(${SEVERITY_TOKENS[severity]})` }}
      aria-hidden
    />
  );
}

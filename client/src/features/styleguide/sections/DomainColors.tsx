import { DomainBadge } from '@/features/styleguide/DomainBadge';

const PRODUCT_STATUS = [
  { label: 'idea', fg: '--status-idea-fg', bg: '--status-idea-bg' },
  { label: 'development', fg: '--status-development-fg', bg: '--status-development-bg' },
  { label: 'testing', fg: '--status-testing-fg', bg: '--status-testing-bg' },
  { label: 'production', fg: '--status-production-fg', bg: '--status-production-bg' },
  { label: 'paused', fg: '--status-paused-fg', bg: '--status-paused-bg' },
] as const;

const PRIORITY = [
  { label: 'low', fg: '--priority-low' },
  { label: 'medium', fg: '--priority-medium' },
  { label: 'high', fg: '--priority-high' },
  { label: 'urgent', fg: '--priority-urgent' },
] as const;

const SEVERITY = [
  { label: 'critical', fg: '--severity-critical' },
  { label: 'high', fg: '--severity-high' },
  { label: 'medium', fg: '--severity-medium' },
  { label: 'low', fg: '--severity-low' },
] as const;

const PAYMENT = [
  { label: 'paid', fg: '--payment-paid' },
  { label: 'pending', fg: '--payment-pending' },
  { label: 'overdue', fg: '--payment-overdue' },
] as const;

function BadgeRow({
  title,
  items,
}: {
  title: string;
  items: ReadonlyArray<{ label: string; fg: string; bg?: string }>;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-[140px_1fr] sm:items-center sm:gap-6">
      <div className="font-mono text-xs text-muted-foreground">{title}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => (
          <DomainBadge key={it.label} label={it.label} fg={it.fg} bg={it.bg} />
        ))}
      </div>
    </div>
  );
}

export function DomainColors() {
  return (
    <div className="space-y-4">
      <BadgeRow title="product status" items={PRODUCT_STATUS} />
      <BadgeRow title="priority" items={PRIORITY} />
      <BadgeRow title="severity" items={SEVERITY} />
      <BadgeRow title="payment status" items={PAYMENT} />
    </div>
  );
}

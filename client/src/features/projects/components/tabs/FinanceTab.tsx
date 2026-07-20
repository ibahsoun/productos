import { useMemo, useState } from 'react';
import {
  Landmark,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Table2,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { FinanceEntry, FinanceKind, Project } from '@productos/shared';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { CountUp } from '@/components/CountUp';
import { EmptyState } from '@/components/EmptyState';
import { StatCard, StatCardSkeleton } from '@/components/StatCard';
import { Widget } from '@/components/Widget';
import { ChartLegend } from '@/features/dashboard/charts/ChartLegend';
import { ChartShell } from '@/features/dashboard/charts/ChartShell';
import { ChartTooltip } from '@/features/dashboard/charts/ChartTooltip';
import { useChartColors } from '@/features/dashboard/charts/useChartColors';
import { formatCurrency } from '@/features/dashboard/lib/dashboard-data';
import { humanize } from '../../lib/labels';
import { useDeleteFinanceEntry, useFinanceEntries } from '../../api/useFinance';
import { FinanceEntryDialog } from '../FinanceEntryDialog';

const formatMoney = (n: number) => `$${n.toLocaleString()}`;
/** Negative-aware money: -1234 → "-$1,234". */
const formatSigned = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString()}`;

/** "2026-07" → "Jul 2026". */
function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/** "2026-12" → "2027-01". */
function nextMonth(month: string): string {
  let [y, m] = month.split('-').map(Number) as [number, number];
  m += 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

interface MonthTotals {
  month: string;
  label: string;
  investment: number;
  revenue: number;
  expense: number;
}

/**
 * Per-month totals from the earliest to the latest month present, ascending —
 * gap months are filled with zeros so the chart axis stays continuous.
 */
function buildMonthlyTotals(entries: FinanceEntry[]): MonthTotals[] {
  if (entries.length === 0) return [];
  const months = entries.map((e) => e.month).sort();
  const last = months[months.length - 1]!;
  const rows: MonthTotals[] = [];
  const byMonth = new Map<string, MonthTotals>();
  for (let m = months[0]!; ; m = nextMonth(m)) {
    const row: MonthTotals = { month: m, label: monthLabel(m), investment: 0, revenue: 0, expense: 0 };
    rows.push(row);
    byMonth.set(m, row);
    if (m === last || rows.length > 600) break; // guard against malformed months
  }
  for (const e of entries) {
    const row = byMonth.get(e.month);
    if (row) row[e.kind] += e.amount;
  }
  return rows;
}

/**
 * Finance hub: all-time totals, a monthly grouped-bar cash-flow chart, a per-month
 * summary table with running net, and the raw entries grouped by month.
 */
export function FinanceTab({ project }: { project: Project }) {
  const entries = useFinanceEntries(project.id);
  const deleteEntry = useDeleteFinanceEntry(project.id);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<FinanceEntry | undefined>();
  const [deleting, setDeleting] = useState<FinanceEntry | undefined>();

  const list = useMemo(() => entries.data ?? [], [entries.data]);

  const totals = useMemo(() => {
    const t: Record<FinanceKind, number> = { investment: 0, revenue: 0, expense: 0 };
    for (const e of list) t[e.kind] += e.amount;
    return t;
  }, [list]);
  const net = totals.revenue - totals.expense;

  const monthly = useMemo(() => buildMonthlyTotals(list), [list]);

  const openCreate = () => {
    setEditing(undefined);
    setFormOpen(true);
  };

  const openEdit = (entry: FinanceEntry) => {
    setEditing(entry);
    setFormOpen(true);
  };

  if (entries.isError) {
    return (
      <Widget title="Finance" icon={Wallet} error onRetry={() => entries.refetch()}>
        {null}
      </Widget>
    );
  }

  if (entries.isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const newEntryButton = (
    <Button size="sm" onClick={openCreate}>
      <Plus /> New entry
    </Button>
  );

  return (
    <div className="space-y-4">
      {list.length === 0 ? (
        <Widget title="Finance" icon={Wallet} action={newEntryButton}>
          <EmptyState
            icon={Wallet}
            title="No finance entries yet"
            description="Track monthly investments, revenue and expenses to see totals, trends and your running net."
            action={newEntryButton}
          />
        </Widget>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total invested"
              count={totals.investment}
              format={formatMoney}
              icon={Landmark}
            />
            <StatCard
              label="Total revenue"
              count={totals.revenue}
              format={formatMoney}
              icon={TrendingUp}
            />
            <StatCard
              label="Total expenses"
              count={totals.expense}
              format={formatMoney}
              icon={TrendingDown}
            />
            <NetCard net={net} />
          </div>

          <MonthlyFinanceChart rows={monthly} />

          <Widget title="Monthly summary" icon={Table2}>
            <MonthlyTable rows={monthly} />
          </Widget>

          <Widget title="Entries" icon={Receipt} action={newEntryButton}>
            <EntriesList entries={list} onEdit={openEdit} onDelete={setDeleting} />
          </Widget>
        </>
      )}

      <FinanceEntryDialog
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(undefined);
        }}
        projectId={project.id}
        entry={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) deleteEntry.mutate(deleting.id);
          setDeleting(undefined);
        }}
        title="Delete finance entry?"
        description={
          deleting
            ? `The ${humanize(deleting.kind).toLowerCase()} of ${formatMoney(deleting.amount)} in ${monthLabel(deleting.month)} will be permanently removed.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

/** Net = revenue − expenses; mirrors StatCard but tints the value by sign. */
function NetCard({ net }: { net: number }) {
  const positive = net >= 0;
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between">
        <span className="flex size-9 items-center justify-center rounded-md bg-accent text-muted-foreground [&_svg]:size-[18px]">
          <Scale />
        </span>
      </div>
      <p className="mt-4 font-label text-[11px] uppercase tracking-[0.02em] text-muted-foreground">
        Net
      </p>
      <p
        className={cn(
          'mt-1 font-display text-2xl font-bold tracking-tight tabular-nums',
          positive ? 'text-success' : 'text-destructive',
        )}
      >
        <CountUp value={net} format={formatSigned} />
      </p>
    </Card>
  );
}

/**
 * Grouped bars per month — investment, revenue, expense — on the shared dashboard
 * chart shell. Series → token assignment is fixed (never re-ranked): indigo
 * (--chart-1), teal-green (--chart-3), rose (--chart-7) — this trio keeps the
 * adjacent bars distinguishable under color-vision deficiency.
 */
function MonthlyFinanceChart({ rows }: { rows: MonthTotals[] }) {
  const colors = useChartColors();
  const investmentColor = colors.series[0]!;
  const revenueColor = colors.series[2]!;
  const expenseColor = colors.series[6]!;

  const empty = rows.every((r) => r.investment === 0 && r.revenue === 0 && r.expense === 0);

  return (
    <ChartShell
      title="Monthly cash flow"
      loading={false}
      empty={empty}
      legend={
        <ChartLegend
          items={[
            { label: 'Investment', color: investmentColor },
            { label: 'Revenue', color: revenueColor },
            { label: 'Expense', color: expenseColor },
          ]}
        />
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 4 }} barGap={2}>
          <CartesianGrid stroke={colors.border} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: colors.mutedForeground, fontSize: 12 }}
            axisLine={{ stroke: colors.border }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: colors.mutedForeground, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={52}
            tickFormatter={(v: number) => formatCurrency(v)}
          />
          <Tooltip
            cursor={{ fill: colors.border, opacity: 0.25 }}
            content={<ChartTooltip valueFormatter={(v) => formatMoney(v)} />}
          />
          <Bar
            dataKey="investment"
            name="Investment"
            fill={investmentColor}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
          <Bar
            dataKey="revenue"
            name="Revenue"
            fill={revenueColor}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
          <Bar
            dataKey="expense"
            name="Expense"
            fill={expenseColor}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

const HEAD_CLASS =
  'px-4 py-2.5 text-left font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground';
const NUM_HEAD_CLASS = cn(HEAD_CLASS, 'text-right');

/** One row per month (desc): totals, net (rev − exp) and running cumulative net. */
function MonthlyTable({ rows }: { rows: MonthTotals[] }) {
  const tableRows = useMemo(() => {
    let cumulative = 0;
    return rows
      .map((r) => {
        const monthNet = r.revenue - r.expense;
        cumulative += monthNet;
        return { ...r, net: monthNet, cumulative };
      })
      .reverse();
  }, [rows]);

  const netClass = (n: number) =>
    cn(
      'px-4 py-3 text-right font-medium tabular-nums',
      n > 0 && 'text-success',
      n < 0 && 'text-destructive',
    );

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className={HEAD_CLASS}>Month</th>
            <th className={NUM_HEAD_CLASS}>Investment</th>
            <th className={NUM_HEAD_CLASS}>Revenue</th>
            <th className={NUM_HEAD_CLASS}>Expenses</th>
            <th className={NUM_HEAD_CLASS}>Net</th>
            <th className={NUM_HEAD_CLASS}>Cumulative net</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {tableRows.map((r) => (
            <tr key={r.month}>
              <td className="whitespace-nowrap px-4 py-3 font-medium">{r.label}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(r.investment)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(r.revenue)}</td>
              <td className="px-4 py-3 text-right tabular-nums">{formatMoney(r.expense)}</td>
              <td className={netClass(r.net)}>{formatSigned(r.net)}</td>
              <td className={netClass(r.cumulative)}>{formatSigned(r.cumulative)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Kind → token for the pill badge (same pattern as status-badge's DomainBadge). */
const KIND_TOKENS: Record<FinanceKind, string> = {
  investment: '--primary',
  revenue: '--success',
  expense: '--destructive',
};

function KindBadge({ kind }: { kind: FinanceKind }) {
  const token = KIND_TOKENS[kind];
  return (
    <span
      className="inline-flex w-24 items-center justify-center rounded-full px-2.5 py-0.5 font-label text-xs font-medium uppercase tracking-[0.02em]"
      style={{
        color: `var(${token})`,
        backgroundColor: `color-mix(in srgb, var(${token}) 16%, transparent)`,
      }}
    >
      {kind}
    </span>
  );
}

/** Raw entries grouped by month (desc): kind badge, amount, category, description, actions. */
function EntriesList({
  entries,
  onEdit,
  onDelete,
}: {
  entries: FinanceEntry[];
  onEdit: (entry: FinanceEntry) => void;
  onDelete: (entry: FinanceEntry) => void;
}) {
  const groups = useMemo(() => {
    const sorted = [...entries].sort(
      (a, b) => b.month.localeCompare(a.month) || b.createdAt.localeCompare(a.createdAt),
    );
    const out: { month: string; items: FinanceEntry[] }[] = [];
    for (const e of sorted) {
      const last = out[out.length - 1];
      if (last && last.month === e.month) last.items.push(e);
      else out.push({ month: e.month, items: [e] });
    }
    return out;
  }, [entries]);

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.month}>
          <p className="mb-1 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
            {monthLabel(g.month)}
          </p>
          <ul className="divide-y divide-border">
            {g.items.map((entry) => {
              const summary = `${humanize(entry.kind).toLowerCase()} of ${formatMoney(entry.amount)} in ${monthLabel(entry.month)}`;
              return (
                <li key={entry.id} className="flex flex-wrap items-center gap-3 py-3">
                  <KindBadge kind={entry.kind} />
                  <span className="w-20 text-sm font-medium tabular-nums">
                    {formatMoney(entry.amount)}
                  </span>
                  <div className="min-w-0 flex-1">
                    {entry.category && <p className="truncate text-sm">{entry.category}</p>}
                    {entry.description && (
                      <p className="truncate text-xs text-muted-foreground">{entry.description}</p>
                    )}
                  </div>
                  <div className="flex items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-foreground"
                      aria-label={`Edit ${summary}`}
                      onClick={() => onEdit(entry)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      aria-label={`Delete ${summary}`}
                      onClick={() => onDelete(entry)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

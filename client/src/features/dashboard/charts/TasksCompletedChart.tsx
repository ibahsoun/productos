import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTasksCompletedSeries } from '../api/useDashboard';
import { useChartColors } from './useChartColors';
import { ChartLegend } from './ChartLegend';
import { ChartShell } from './ChartShell';
import { ChartTooltip } from './ChartTooltip';

const GRADIENT_ID = 'tasksCompletedFill';

/** Cumulative completed tasks over the last 7 months. */
export function TasksCompletedChart() {
  const series = useTasksCompletedSeries();
  const colors = useChartColors();
  const accent = colors.series[2]!; // teal-green

  const data = series.data ?? [];
  const empty = data.every((d) => d.completed === 0);

  return (
    <ChartShell
      title="Tasks Completed Over Time"
      loading={series.isLoading}
      empty={empty}
      error={series.isError}
      onRetry={() => series.refetch()}
      legend={<ChartLegend items={[{ label: 'Completed', color: accent }]} />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity={0.35} />
              <stop offset="100%" stopColor={accent} stopOpacity={0} />
            </linearGradient>
          </defs>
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
            width={40}
            allowDecimals={false}
          />
          <Tooltip cursor={{ stroke: colors.border }} content={<ChartTooltip />} />
          <Area
            type="monotone"
            dataKey="completed"
            name="Completed"
            stroke={accent}
            strokeWidth={2}
            fill={`url(#${GRADIENT_ID})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

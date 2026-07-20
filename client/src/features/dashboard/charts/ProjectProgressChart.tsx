import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useProjectProgressSeries } from '../api/useDashboard';
import { useChartColors } from './useChartColors';
import { ChartLegend } from './ChartLegend';
import { ChartShell } from './ChartShell';
import { ChartTooltip } from './ChartTooltip';

/** Velocity / milestone progress across the top products over the last 7 months. */
export function ProjectProgressChart() {
  const progress = useProjectProgressSeries();
  const colors = useChartColors();

  const loading = progress.isLoading;
  const series = progress.data ?? { data: [], keys: [] };

  const legendItems = series.keys.map((label, i) => ({
    label,
    color: colors.series[i % colors.series.length]!,
  }));

  return (
    <ChartShell
      title="Project Progress"
      loading={loading}
      empty={series.keys.length === 0}
      error={progress.isError}
      onRetry={() => progress.refetch()}
      legend={<ChartLegend items={legendItems} />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series.data} margin={{ top: 8, right: 8, bottom: 0, left: -4 }}>
          <CartesianGrid stroke={colors.border} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: colors.mutedForeground, fontSize: 12 }}
            axisLine={{ stroke: colors.border }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: colors.mutedForeground, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: colors.border }}
            content={<ChartTooltip valueFormatter={(v) => `${v}%`} />}
          />
          {series.keys.map((key, i) => (
            <Line
              key={key}
              type="monotone"
              dataKey={key}
              stroke={colors.series[i % colors.series.length]}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

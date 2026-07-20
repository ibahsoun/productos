import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useRevenueSeries } from '../api/useDashboard';
import { useChartColors } from './useChartColors';
import { ChartLegend } from './ChartLegend';
import { ChartShell } from './ChartShell';
import { ChartTooltip } from './ChartTooltip';
import { formatCurrency } from '../lib/dashboard-data';

/** Monthly recurring revenue over the last 7 months. */
export function RevenueChart() {
  const series = useRevenueSeries();
  const colors = useChartColors();
  const accent = colors.series[0]!; // indigo

  const data = series.data ?? [];
  const empty = data.every((d) => d.revenue === 0);

  return (
    <ChartShell
      title="Revenue Analytics"
      loading={series.isLoading}
      empty={empty}
      error={series.isError}
      onRetry={() => series.refetch()}
      legend={<ChartLegend items={[{ label: 'MRR', color: accent }]} />}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 4 }}>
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
            content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />}
          />
          <Bar dataKey="revenue" name="MRR" fill={accent} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

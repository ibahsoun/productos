import type { TooltipProps } from 'recharts';

type ValueFormatter = (value: number, name: string) => string;

/**
 * Custom Recharts tooltip styled with the popover/glass tokens (DESIGN.md §6),
 * not Recharts' defaults — so it themes automatically in light + dark.
 */
export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: TooltipProps<number, string> & { valueFormatter?: ValueFormatter }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="min-w-[9rem] rounded-md border border-glass-border bg-glass-bg px-3 py-2 shadow-2xl backdrop-blur-xl">
      {label != null && (
        <div className="mb-1.5 font-label text-[11px] uppercase tracking-[0.02em] text-muted-foreground">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-muted-foreground">{entry.name}</span>
            <span className="ml-auto font-mono font-medium text-foreground">
              {valueFormatter && typeof entry.value === 'number'
                ? valueFormatter(entry.value, String(entry.name))
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Recharts palette per DESIGN.md §2 — harmonious in both modes (shared tokens).
const CHART_COLORS = [
  { name: 'chart-1', label: 'indigo', varName: '--chart-1' },
  { name: 'chart-2', label: 'lavender', varName: '--chart-2' },
  { name: 'chart-3', label: 'teal-green', varName: '--chart-3' },
  { name: 'chart-4', label: 'amber', varName: '--chart-4' },
  { name: 'chart-5', label: 'blue', varName: '--chart-5' },
  { name: 'chart-6', label: 'violet', varName: '--chart-6' },
  { name: 'chart-7', label: 'rose', varName: '--chart-7' },
] as const;

export function ChartPalette() {
  return (
    <div className="flex flex-wrap gap-4">
      {CHART_COLORS.map((c) => (
        <div key={c.name} className="space-y-2">
          <div
            className="h-16 w-24 rounded-md border border-border"
            style={{ backgroundColor: `var(${c.varName})` }}
          />
          <div className="font-mono text-[11px] text-foreground">{c.name}</div>
          <div className="font-mono text-[11px] text-muted-foreground">{c.label}</div>
        </div>
      ))}
    </div>
  );
}

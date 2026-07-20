import { useEffect, useState } from 'react';
import { useTheme } from '@/app/theme-provider';

export interface ChartColors {
  /** Ordered series palette (--chart-1..7). */
  series: string[];
  foreground: string;
  mutedForeground: string;
  border: string;
}

/** Read the *resolved* token values from the document root right now. */
function readChartColors(): ChartColors {
  const styles = getComputedStyle(document.documentElement);
  const get = (name: string) => styles.getPropertyValue(name).trim();
  return {
    series: [
      get('--chart-1'),
      get('--chart-2'),
      get('--chart-3'),
      get('--chart-4'),
      get('--chart-5'),
      get('--chart-6'),
      get('--chart-7'),
    ],
    foreground: get('--foreground'),
    mutedForeground: get('--muted-foreground'),
    border: get('--border'),
  };
}

/**
 * Resolve chart colors from CSS tokens, re-reading whenever the theme flips so
 * Recharts (which needs literal color values, not classes) re-renders with the
 * correct light/dark axes, gridlines, and labels.
 *
 * The re-read is deferred to rAF so it runs AFTER the ThemeProvider has toggled the
 * `dark` class on <html>, avoiding a stale read from effect-ordering.
 */
export function useChartColors(): ChartColors {
  const { theme } = useTheme();
  const [colors, setColors] = useState<ChartColors>(readChartColors);

  useEffect(() => {
    const id = requestAnimationFrame(() => setColors(readChartColors()));
    return () => cancelAnimationFrame(id);
  }, [theme]);

  return colors;
}

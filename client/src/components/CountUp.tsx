import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/lib/use-reduced-motion';

interface CountUpProps {
  /** Target value. Counts up from 0 on mount, then animates old → new on change. */
  value: number;
  /** Formats the (rounded) running number for display. */
  format?: (n: number) => string;
  durationMs?: number;
  className?: string;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Animated number. Counts up on mount and tweens to each new target when the value
 * changes — but does nothing when the value is unchanged (so a background refetch that
 * returns the same number never re-janks). Snaps instantly under prefers-reduced-motion.
 */
export function CountUp({ value, format = (n) => n.toLocaleString(), durationMs = 700, className }: CountUpProps) {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  const displayRef = useRef(reduced ? value : 0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduced) {
      displayRef.current = value;
      setDisplay(value);
      return;
    }
    const from = displayRef.current;
    if (from === value) return; // unchanged target → no work, no jank

    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const next = Math.round(from + (value - from) * easeOutCubic(t));
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value, reduced, durationMs]);

  return <span className={className}>{format(display)}</span>;
}

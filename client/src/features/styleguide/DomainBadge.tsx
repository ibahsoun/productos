import type { CSSProperties } from 'react';

interface DomainBadgeProps {
  label: string;
  /** CSS variable name for the text color, e.g. "--priority-low". */
  fg: string;
  /**
   * CSS variable name for the background. When omitted (priority / severity /
   * payment, which define only a text color in DESIGN.md §2) a low-saturation
   * pill bg is derived from the text color.
   */
  bg?: string;
}

/** A pill badge whose colors come entirely from DESIGN.md §2 tokens — no hardcoded hex. */
export function DomainBadge({ label, fg, bg }: DomainBadgeProps) {
  const style: CSSProperties = {
    color: `var(${fg})`,
    backgroundColor: bg
      ? `var(${bg})`
      : `color-mix(in srgb, var(${fg}) 16%, transparent)`,
  };
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 font-label text-xs font-medium uppercase tracking-[0.02em]"
      style={style}
    >
      {label}
    </span>
  );
}

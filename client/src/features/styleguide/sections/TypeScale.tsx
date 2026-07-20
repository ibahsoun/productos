// Type scale per DESIGN.md §3. Sizes/weights/tracking via arbitrary utilities;
// font families come from the font-* tokens in tailwind.config.js.
const SAMPLES = [
  {
    name: 'display-lg',
    meta: 'Inter · 48/56 · 700 · -0.02em',
    className: 'font-display text-[48px] leading-[56px] font-bold tracking-[-0.02em]',
    text: 'ProductOS',
  },
  {
    name: 'headline-lg',
    meta: 'Inter · 32/40 · 600 · -0.02em',
    className: 'font-display text-[32px] leading-[40px] font-semibold tracking-[-0.02em]',
    text: 'Plan, build, ship',
  },
  {
    name: 'headline-md',
    meta: 'Inter · 24/32 · 600 · -0.01em',
    className: 'font-display text-[24px] leading-[32px] font-semibold tracking-[-0.01em]',
    text: 'Active products',
  },
  {
    name: 'body-lg',
    meta: 'Inter · 16/24 · 400',
    className: 'font-sans text-[16px] leading-[24px] font-normal',
    text: 'The quick brown fox jumps over the lazy dog.',
  },
  {
    name: 'body-md',
    meta: 'Inter · 14/20 · 400 · default body',
    className: 'font-sans text-[14px] leading-[20px] font-normal',
    text: 'The quick brown fox jumps over the lazy dog.',
  },
  {
    name: 'label-md',
    meta: 'Geist · 12/16 · 500 · 0.02em · UPPERCASE',
    className:
      'font-label text-[12px] leading-[16px] font-medium tracking-[0.02em] uppercase',
    text: 'In progress',
  },
  {
    name: 'mono-sm',
    meta: 'JetBrains Mono · 12/18 · 400',
    className: 'font-mono text-[12px] leading-[18px] font-normal',
    text: 'PRD-1042 · ⌘K · 99.98%',
  },
] as const;

export function TypeScale() {
  return (
    <div className="space-y-5">
      {SAMPLES.map((s) => (
        <div
          key={s.name}
          className="grid grid-cols-1 gap-1 border-b border-border pb-4 last:border-0 last:pb-0 sm:grid-cols-[160px_1fr] sm:gap-6"
        >
          <div className="pt-1">
            <div className="font-mono text-xs text-foreground">{s.name}</div>
            <div className="font-mono text-[11px] text-muted-foreground">{s.meta}</div>
          </div>
          <div className={s.className}>{s.text}</div>
        </div>
      ))}
    </div>
  );
}

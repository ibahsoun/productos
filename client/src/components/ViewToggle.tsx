import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ViewOption<T extends string> {
  value: T;
  icon: LucideIcon;
  label: string;
}

/** Generic segmented icon toggle (grid ↔ list, etc.). Reused across list modules. */
export function ViewToggle<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: ViewOption<T>[];
}) {
  return (
    <div className="inline-flex items-center rounded-md border border-border p-0.5">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-label={option.label}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-[6px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4',
              active
                ? 'bg-accent text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <option.icon />
          </button>
        );
      })}
    </div>
  );
}

import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOverlay } from './use-overlay';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Edge the panel slides from. Default: right. */
  side?: 'right' | 'left';
  className?: string;
}

/**
 * Slide-over side panel. Glassmorphic per DESIGN.md §6 (backdrop blur over
 * --glass-bg + --glass-border + soft long shadow). Accessible: role="dialog",
 * aria-modal, labelled/described by the title/description, focus trap + Escape via
 * [[useOverlay]]. Used by the Tasks detail sheet (Part 3) and reused by Bugs / Team
 * / Settings later.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  side = 'right',
  className,
}: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useOverlay(open, onClose, panelRef);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        className="fixed inset-0 bg-foreground/30 backdrop-blur-[2px]"
        aria-hidden
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'fixed inset-y-0 flex w-full max-w-md flex-col border-glass-border bg-glass-bg text-popover-foreground shadow-2xl backdrop-blur-xl outline-none',
          side === 'right' ? 'right-0 border-l' : 'left-0 border-r',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-glass-border px-6 py-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold leading-tight">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close panel"
            onClick={onClose}
            className="-mr-2 inline-flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:size-4"
          >
            <X />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">{children}</div>

        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-glass-border px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

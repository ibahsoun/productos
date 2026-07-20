import { useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOverlay } from './use-overlay';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Optional footer row (e.g. Cancel / Save actions). */
  footer?: ReactNode;
  className?: string;
}

/**
 * Centered modal dialog. Glassmorphic per DESIGN.md §6 (backdrop blur over
 * --glass-bg + --glass-border + soft long shadow), 24px radius (§4 xl, modal
 * surfaces). Accessible: role="dialog", aria-modal, labelled/described by the
 * title/description, focus trap + Escape via [[useOverlay]]. Dependency-free,
 * matching menu.tsx. Reused by Bugs / Team / Settings later.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useOverlay(open, onClose, panelRef);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:items-center">
      {/* Backdrop */}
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
          'relative z-10 my-8 w-full max-w-lg rounded-xl border border-glass-border bg-glass-bg text-popover-foreground shadow-2xl backdrop-blur-xl outline-none',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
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
            aria-label="Close dialog"
            onClick={onClose}
            className="-mr-2 -mt-1 inline-flex size-8 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:size-4"
          >
            <X />
          </button>
        </div>

        <div className="px-6 py-4">{children}</div>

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

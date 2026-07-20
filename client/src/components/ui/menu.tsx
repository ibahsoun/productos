import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface MenuProps {
  trigger: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom';
  align?: 'start' | 'end';
  triggerClassName?: string;
  contentClassName?: string;
  ariaLabel?: string;
}

/** Fixed-position offsets derived from the trigger's viewport rect. */
type Coords = { top?: number; bottom?: number; left?: number; right?: number };

/**
 * Minimal glassmorphic popover menu (DESIGN.md §6 — backdrop blur over --glass-bg
 * + --glass-border + soft long shadow). Closes on outside pointerdown and Escape.
 *
 * The dropdown is rendered in a portal with `position: fixed`, anchored to the
 * trigger's bounding rect, so it is never clipped by an ancestor's `overflow-hidden`
 * (e.g. the task list's rounded card). Kept dependency-free.
 */
export function Menu({
  trigger,
  children,
  side = 'bottom',
  align = 'start',
  triggerClassName,
  contentClassName,
  ariaLabel,
}: MenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<Coords>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  // Anchor the menu to the trigger using viewport coordinates (for position: fixed).
  // We pin one vertical + one horizontal edge so the menu width/height never need
  // measuring before paint.
  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 8;
    const next: Coords = {};
    if (side === 'top') next.bottom = window.innerHeight - r.top + gap;
    else next.top = r.bottom + gap;
    if (align === 'end') next.right = window.innerWidth - r.right;
    else next.left = r.left;
    setCoords(next);
  }, [side, align]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (triggerRef.current?.contains(t) || contentRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    // Keep the menu glued to its trigger while the page scrolls/resizes.
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          triggerClassName,
        )}
      >
        {trigger}
      </button>
      {open
        ? createPortal(
            <div
              ref={contentRef}
              role="menu"
              onClick={() => setOpen(false)}
              style={{ position: 'fixed', ...coords }}
              className={cn(
                'z-50 min-w-[13rem] overflow-hidden rounded-md border border-glass-border bg-glass-bg p-1 text-popover-foreground shadow-2xl backdrop-blur-xl',
                contentClassName,
              )}
            >
              {children}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

const itemClass =
  'flex w-full items-center gap-2.5 rounded px-2.5 py-1.5 text-sm text-popover-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground';

interface MenuItemProps {
  children: ReactNode;
  to?: string;
  onClick?: () => void;
  className?: string;
}

/** A menu row — renders a router Link when `to` is given, otherwise a button. */
export function MenuItem({ children, to, onClick, className }: MenuItemProps) {
  if (to) {
    return (
      <Link to={to} onClick={onClick} className={cn(itemClass, 'text-left', className)} role="menuitem">
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cn(itemClass, 'text-left', className)} role="menuitem">
      {children}
    </button>
  );
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return (
    <div className="px-2.5 py-1.5 font-label text-[11px] uppercase tracking-[0.02em] text-muted-foreground">
      {children}
    </div>
  );
}

export function MenuSeparator() {
  return <div className="my-1 h-px bg-border" role="separator" />;
}

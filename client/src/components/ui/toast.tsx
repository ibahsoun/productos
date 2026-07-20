import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastVariant = 'default' | 'success' | 'error';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastOptions {
  description?: string;
  variant?: ToastVariant;
  /** Auto-dismiss after this many ms (default 5000; errors 8000). */
  duration?: number;
}

interface ToastContextValue {
  toast: (title: string, options?: ToastOptions) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

/** Fire toast notifications from anywhere under <ToastProvider>. */
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within <ToastProvider>');
  return ctx;
}

// Monotonic id source — avoids Date.now()/Math.random() (unavailable in some runtimes).
let idSeq = 0;

/**
 * Lightweight toast system (glass surface per DESIGN.md §6). Stacks bottom-right,
 * auto-dismisses, manual close. Dependency-free, matching menu.tsx / dialog.tsx.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    const tm = timers.current.get(id);
    if (tm) {
      clearTimeout(tm);
      timers.current.delete(id);
    }
  }, []);

  const push = useCallback(
    (title: string, options?: ToastOptions) => {
      const id = ++idSeq;
      const variant = options?.variant ?? 'default';
      setToasts((list) => [...list, { id, title, description: options?.description, variant }]);
      const duration = options?.duration ?? (variant === 'error' ? 8000 : 5000);
      timers.current.set(id, setTimeout(() => dismiss(id), duration));
    },
    [dismiss],
  );

  // Clear any pending timers on unmount.
  useEffect(() => {
    const map = timers.current;
    return () => map.forEach(clearTimeout);
  }, []);

  const value: ToastContextValue = {
    toast: push,
    success: (title, description) => push(title, { description, variant: 'success' }),
    error: (title, description) => push(title, { description, variant: 'error' }),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2">
          {toasts.map((t) => (
            <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

const VARIANT_META: Record<ToastVariant, { Icon: typeof Info; accent: string }> = {
  default: { Icon: Info, accent: 'text-foreground' },
  success: { Icon: CheckCircle2, accent: 'text-emerald-500' },
  error: { Icon: AlertCircle, accent: 'text-destructive' },
};

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: () => void }) {
  const { Icon, accent } = VARIANT_META[toast.variant];
  return (
    <div
      role={toast.variant === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto flex items-start gap-3 rounded-lg border border-glass-border bg-glass-bg p-3.5 shadow-2xl backdrop-blur-xl"
    >
      <Icon className={cn('mt-0.5 size-5 shrink-0', accent)} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 break-words text-xs text-muted-foreground">{toast.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={onDismiss}
        className="-mr-1 -mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-4"
      >
        <X />
      </button>
    </div>
  );
}

import { Boxes, Loader2 } from 'lucide-react';
import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { useAuth } from './AuthProvider';

/**
 * Standalone shell for the auth pages — rendered OUTSIDE AppLayout, so no sidebar or
 * topbar. Centered card over the brand background with the DESIGN.md AI glow (§6).
 * Anyone already signed in is sent straight into the app.
 */
export function AuthLayout() {
  const { status } = useAuth();
  const [params] = useSearchParams();

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (status === 'authenticated') {
    return <Navigate to={params.get('from') || '/'} replace />;
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
      {/* AI glow (DESIGN.md §6) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-ai-glow" aria-hidden />

      <div className="relative w-full max-w-sm">
        {/* Brand */}
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-3 inline-flex size-11 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Boxes className="size-6" />
          </span>
          <h1 className="text-xl font-semibold tracking-[-0.01em]">ProductOS</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Product &amp; project management for software teams.
          </p>
        </div>

        {/* Form card — 16px radius, 1px border, glass surface (DESIGN.md §6/§7) */}
        <div className="rounded-lg border border-glass-border bg-glass-bg p-6 shadow-2xl backdrop-blur-xl sm:p-7">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

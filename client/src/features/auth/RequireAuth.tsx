import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthProvider';

/**
 * Route guard for the application shell. While the session is hydrating it shows a
 * centered spinner; once resolved it either renders the nested routes or redirects
 * unauthenticated visitors to /sign-in (remembering where they were headed).
 */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="size-6 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    const from = location.pathname + location.search;
    return <Navigate to={`/sign-in?from=${encodeURIComponent(from)}`} replace />;
  }

  return <Outlet />;
}

import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/store/ui-store';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { CommandPalette } from '@/components/CommandPalette';
import { FloatingAssistant } from '@/components/FloatingAssistant';

/** Application shell: collapsible sidebar (mobile drawer) + sticky top bar + routed content. */
export function AppLayout() {
  const { sidebarCollapsed, mobileNavOpen, closeMobileNav } = useUiStore();
  const location = useLocation();

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    closeMobileNav();
  }, [location.pathname, closeMobileNav]);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* Skip link — first focusable element; reveals on keyboard focus (a11y). */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 transition-[width] duration-motion-slow ease-motion lg:block',
          sidebarCollapsed ? 'w-16' : 'w-60',
        )}
      >
        <Sidebar collapsed={sidebarCollapsed} />
      </aside>

      {/* Mobile drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-foreground/30 backdrop-blur-sm animate-in fade-in duration-motion"
            onClick={closeMobileNav}
            aria-hidden
          />
          <aside className="absolute left-0 top-0 h-full w-60 shadow-2xl animate-in slide-in-from-left duration-motion-slow ease-motion">
            <Sidebar collapsed={false} onNavigate={closeMobileNav} />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">
          <Outlet />
        </main>
      </div>

      {/* Global command palette (⌘K) */}
      <CommandPalette />

      {/* Context-aware AI bar, floating on every screen */}
      <FloatingAssistant />
    </div>
  );
}

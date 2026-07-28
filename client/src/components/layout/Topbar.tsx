import { Bell, LogOut, Menu as MenuIcon, Moon, PanelLeft, Search, Settings, Sun } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '@/app/theme-provider';
import { useUiStore } from '@/store/ui-store';
import { useAuth } from '@/features/auth/AuthProvider';
import { Avatar } from '@/components/ui/avatar';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/menu';

function IconButton({
  label,
  onClick,
  to,
  children,
}: {
  label: string;
  onClick?: () => void;
  to?: string;
  children: React.ReactNode;
}) {
  const className =
    'inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[18px]';
  if (to) {
    return (
      <Link to={to} aria-label={label} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" aria-label={label} onClick={onClick} className={className}>
      {children}
    </button>
  );
}

export function Topbar() {
  const { theme, toggleTheme } = useTheme();
  const { toggleSidebar, openMobileNav, openCommandPalette } = useUiStore();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const displayName = user?.name ?? 'Account';

  const handleSignOut = () => {
    signOut();
    navigate('/sign-in', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-glass-bg px-3 backdrop-blur-xl sm:px-4">
      {/* Sidebar controls */}
      <button
        type="button"
        aria-label="Open navigation"
        onClick={openMobileNav}
        className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
      >
        <MenuIcon className="size-[18px]" />
      </button>
      <button
        type="button"
        aria-label="Collapse sidebar"
        onClick={toggleSidebar}
        className="hidden size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"
      >
        <PanelLeft className="size-[18px]" />
      </button>

      {/* Global search — opens the command palette (⌘K) */}
      <button
        type="button"
        aria-label="Open command palette"
        onClick={openCommandPalette}
        className="group flex h-9 min-w-0 max-w-md flex-1 items-center gap-2 rounded border border-input bg-background/40 px-3 text-sm text-muted-foreground transition-colors hover:border-ring/60 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <Search className="size-4 shrink-0" />
        <span className="flex-1 truncate text-left">
          {/* Short label on mobile so the field never wraps or overflows the header. */}
          <span className="sm:hidden">Search…</span>
          <span className="hidden sm:inline">Search products, tasks, or members…</span>
        </span>
        <kbd className="hidden items-center gap-0.5 rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-flex">
          ⌘K
        </kbd>
      </button>

      {/* Right actions */}
      <div className="ml-auto flex items-center gap-3">
        <IconButton label="Notifications" to="/notifications">
          <Bell />
        </IconButton>
        <IconButton label="Settings" to="/settings">
          <Settings />
        </IconButton>
        <IconButton
          label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          onClick={toggleTheme}
        >
          {isDark ? <Sun /> : <Moon />}
        </IconButton>

        <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />

        <Menu
          align="end"
          ariaLabel="Open account menu"
          triggerClassName="rounded-full"
          contentClassName="w-56"
          trigger={<Avatar name={displayName} />}
        >
          <MenuLabel>{displayName}</MenuLabel>
          <MenuItem to="/settings">Profile</MenuItem>
          <MenuItem to="/settings">Settings</MenuItem>
          <MenuSeparator />
          <MenuItem onClick={handleSignOut}>
            <LogOut />
            Sign out
          </MenuItem>
        </Menu>
      </div>
    </header>
  );
}

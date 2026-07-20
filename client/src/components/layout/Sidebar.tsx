import { NavLink, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ChevronsUpDown,
  LogOut,
  Palette,
  Plus,
  Settings,
  UserCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/menu';
import { NAV_GROUPS } from '@/components/layout/nav-config';

interface SidebarProps {
  collapsed: boolean;
  /** Called after a nav item is chosen — used to close the mobile drawer. */
  onNavigate?: () => void;
}

export function Sidebar({ collapsed, onNavigate }: SidebarProps) {
  const navigate = useNavigate();
  // The create dialog lives on the Projects page; jump there and signal it to open.
  const goNewProject = () => {
    navigate('/projects', { state: { openNewProject: true } });
    onNavigate?.();
  };

  return (
    <div className="flex h-full w-full flex-col border-r border-border bg-card">
      {/* Workspace switcher */}
      <div className="p-3">
        <Menu
          ariaLabel="Switch workspace"
          triggerClassName={cn(
            'rounded-md transition-colors hover:bg-accent',
            collapsed ? 'p-1.5' : 'p-2',
          )}
          contentClassName="w-60"
          trigger={
            <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Boxes className="size-5" />
              </span>
              {!collapsed && (
                <>
                  <span className="flex-1 text-left leading-tight">
                    <span className="block font-display text-sm font-semibold">
                      ProductOS
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Acme Workspace
                    </span>
                  </span>
                  <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
                </>
              )}
            </div>
          }
        >
          <MenuLabel>Workspaces</MenuLabel>
          <MenuItem onClick={onNavigate}>
            <Boxes /> Acme Workspace
          </MenuItem>
          <MenuItem onClick={onNavigate}>
            <Boxes /> Personal
          </MenuItem>
          <MenuSeparator />
          <MenuItem to="/settings" onClick={onNavigate}>
            <Settings /> Workspace settings
          </MenuItem>
        </Menu>
      </div>

      {/* New project */}
      <div className="px-3 pb-2">
        {collapsed ? (
          <Button size="icon" className="w-full" aria-label="New project" onClick={goNewProject}>
            <Plus />
          </Button>
        ) : (
          <Button className="w-full" onClick={goNewProject}>
            <Plus /> New Project
          </Button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {collapsed ? (
              <div className="mx-auto h-px w-6 bg-border" aria-hidden />
            ) : (
              <p className="px-3 pb-1 font-label text-[11px] uppercase tracking-[0.02em] text-muted-foreground">
                {group.title}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    collapsed && 'justify-center px-0',
                    isActive
                      ? 'bg-accent text-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />
                    )}
                    <item.icon className="size-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* User menu */}
      <div className="border-t border-border p-3">
        <Menu
          side="top"
          ariaLabel="Open user menu"
          triggerClassName={cn(
            'rounded-md transition-colors hover:bg-accent',
            collapsed ? 'p-1.5' : 'p-2',
          )}
          contentClassName="w-60"
          trigger={
            <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
              <Avatar name="Alex Chen" />
              {!collapsed && (
                <>
                  <span className="flex-1 text-left leading-tight">
                    <span className="block text-sm font-medium text-foreground">
                      Alex Chen
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Project Lead
                    </span>
                  </span>
                  <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
                </>
              )}
            </div>
          }
        >
          <MenuLabel>Alex Chen</MenuLabel>
          <MenuItem to="/settings" onClick={onNavigate}>
            <UserCircle /> Profile
          </MenuItem>
          <MenuItem to="/settings" onClick={onNavigate}>
            <Settings /> Settings
          </MenuItem>
          <MenuItem to="/styleguide" onClick={onNavigate}>
            <Palette /> Styleguide
          </MenuItem>
          <MenuSeparator />
          <MenuItem onClick={onNavigate}>
            <LogOut /> Sign out
          </MenuItem>
        </Menu>
      </div>
    </div>
  );
}

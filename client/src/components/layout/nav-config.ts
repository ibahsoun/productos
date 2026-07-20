import {
  LayoutDashboard,
  FolderKanban,
  ListChecks,
  Map,
  Bot,
  Bell,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Match the route exactly (used for the index "/" route). */
  end?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

/** Sidebar navigation, grouped. Routes map 1:1 to the placeholder pages. */
export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Main',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
      { label: 'Projects', to: '/projects', icon: FolderKanban },
      { label: 'Tasks', to: '/tasks', icon: ListChecks },
    ],
  },
  {
    title: 'Planning',
    items: [{ label: 'Roadmaps', to: '/roadmaps', icon: Map }],
  },
  {
    title: 'Organization',
    items: [{ label: 'Shared Space', to: '/shared', icon: Users }],
  },
  {
    title: 'Intelligence',
    items: [{ label: 'AI Assistant', to: '/assistant', icon: Bot }],
  },
];

/**
 * Destinations reached from the top bar rather than the sidebar (bell / gear).
 * Kept here so the command palette has a single source for all sections.
 */
export const SYSTEM_NAV: NavItem[] = [
  { label: 'Notifications', to: '/notifications', icon: Bell },
  { label: 'Settings', to: '/settings', icon: Settings },
];

/** All navigable sections, flattened — sidebar groups + top-bar destinations. */
export const ALL_NAV_ITEMS: NavItem[] = [
  ...NAV_GROUPS.flatMap((group) => group.items),
  ...SYSTEM_NAV,
];

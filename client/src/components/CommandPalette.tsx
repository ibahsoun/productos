import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  Bug,
  Check,
  FolderPlus,
  ListPlus,
  Moon,
  PackagePlus,
  Search,
  Sun,
} from 'lucide-react';
import { useTheme } from '@/app/theme-provider';
import { useUiStore } from '@/store/ui-store';
import { ALL_NAV_ITEMS } from '@/components/layout/nav-config';

const itemClass =
  'flex cursor-pointer select-none items-center gap-2.5 rounded px-2.5 py-2 text-sm text-popover-foreground outline-none transition-colors data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground';

// Quick-create stubs (no module logic yet — placeholders per the prompt).
const ACTIONS = [
  { label: 'New Project', icon: FolderPlus },
  { label: 'New Task', icon: ListPlus },
  { label: 'New Bug', icon: Bug },
  { label: 'New Product', icon: PackagePlus },
];

/**
 * Global command palette (⌘K / Ctrl+K). Flagship glass surface (DESIGN.md §6/§7):
 * centered, backdrop-blurred over --glass-bg, mono-sm for shortcut hints.
 * Sources navigation from nav-config and theme from the shared useTheme() hook.
 */
export function CommandPalette() {
  const open = useUiStore((s) => s.commandPaletteOpen);
  const closePalette = useUiStore((s) => s.closeCommandPalette);
  const togglePalette = useUiStore((s) => s.toggleCommandPalette);
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  // Global shortcut + Escape to close. Always mounted, so the binding is live everywhere.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePalette();
      } else if (e.key === 'Escape') {
        closePalette();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePalette, closePalette]);

  if (!open) return null;

  const run = (fn: () => void) => {
    closePalette();
    fn();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[15vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-foreground/30 backdrop-blur-sm"
        onClick={closePalette}
        aria-hidden
      />

      {/* Panel */}
      <Command
        label="Command palette"
        className="relative z-10 flex max-h-[60vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-glass-border bg-glass-bg shadow-2xl backdrop-blur-xl [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:font-label [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.02em] [&_[cmdk-group-heading]]:text-muted-foreground"
      >
        <div className="flex items-center gap-2.5 border-b border-glass-border px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Command.Input
            autoFocus
            placeholder="Search, navigate, or run a command…"
            className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        <Command.List className="max-h-[50vh] overflow-y-auto overflow-x-hidden p-2">
          <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
            No results found.
          </Command.Empty>

          <Command.Group heading="Navigation">
            {ALL_NAV_ITEMS.map((item) => (
              <Command.Item
                key={item.to}
                value={`${item.label} ${item.to}`}
                onSelect={() => run(() => navigate(item.to))}
                className={itemClass}
              >
                <item.icon />
                <span>{item.label}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group heading="Actions" className="mt-1">
            {ACTIONS.map((action) => (
              <Command.Item
                key={action.label}
                value={action.label}
                onSelect={() => run(() => undefined)}
                className={itemClass}
              >
                <action.icon />
                <span>{action.label}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group heading="Theme" className="mt-1">
            <Command.Item
              value="Theme Light mode"
              onSelect={() => run(() => setTheme('light'))}
              className={itemClass}
            >
              <Sun />
              <span>Light</span>
              {theme === 'light' && <Check className="ml-auto !text-primary" />}
            </Command.Item>
            <Command.Item
              value="Theme Dark mode"
              onSelect={() => run(() => setTheme('dark'))}
              className={itemClass}
            >
              <Moon />
              <span>Dark</span>
              {theme === 'dark' && <Check className="ml-auto !text-primary" />}
            </Command.Item>
          </Command.Group>
        </Command.List>

        {/* Footer hints — mono-sm per DESIGN.md §7 */}
        <div className="flex items-center justify-end gap-3 border-t border-glass-border px-4 py-2 font-mono text-[11px] text-muted-foreground">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </Command>
    </div>
  );
}

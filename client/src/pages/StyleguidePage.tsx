import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/app/theme-provider';
import { Button } from '@/components/ui/button';
import { Section } from '@/features/styleguide/Section';
import { TypeScale } from '@/features/styleguide/sections/TypeScale';
import { Components } from '@/features/styleguide/sections/Components';
import { DomainColors } from '@/features/styleguide/sections/DomainColors';
import { ChartPalette } from '@/features/styleguide/sections/ChartPalette';

export function StyleguidePage() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-glass-bg backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="font-display text-xl font-semibold tracking-tight">
              Product<span className="text-primary">OS</span>{' '}
              <span className="text-muted-foreground">styleguide</span>
            </h1>
            <p className="font-mono text-xs text-muted-foreground">
              theme: {theme} — verify every token in both modes
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          >
            {isDark ? <Sun /> : <Moon />}
            {isDark ? 'Light' : 'Dark'}
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-12 px-6 py-10">
        <Section title="Typography" description="Inter · Geist · JetBrains Mono (DESIGN.md §3)">
          <TypeScale />
        </Section>

        <Section title="Components" description="Buttons, inputs, and a card (DESIGN.md §7)">
          <Components />
        </Section>

        <Section
          title="Domain colors"
          description="Status / priority / severity / payment chips (DESIGN.md §2)"
        >
          <DomainColors />
        </Section>

        <Section title="Chart palette" description="Recharts series colors (DESIGN.md §2)">
          <ChartPalette />
        </Section>
      </div>
    </main>
  );
}

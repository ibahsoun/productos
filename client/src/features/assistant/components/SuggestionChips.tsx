import { Sparkles } from 'lucide-react';
import { SUGGESTIONS } from '../lib/mockReplies';

/** Empty-state hero + suggestion chips. Applies the §6 AI-glow "powered on" feel. */
export function SuggestionChips({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-10 text-center">
      {/* AI glow behind the hero (DESIGN.md §6) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-ai-glow opacity-80"
        aria-hidden
      />
      <span
        className="relative flex size-12 items-center justify-center rounded-full text-primary [&_svg]:size-6"
        style={{ backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)' }}
        aria-hidden
      >
        <Sparkles />
      </span>
      <h2 className="relative mt-4 font-display text-2xl font-semibold tracking-tight">
        How can I help?
      </h2>
      <p className="relative mt-1 text-sm text-muted-foreground">
        Ask anything, or start from a suggestion.
      </p>

      <div className="relative mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onPick(s.prompt)}
            className="group flex items-center gap-3 rounded-md border border-border bg-card/60 p-3 text-left transition-colors hover:bg-accent"
          >
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-primary [&_svg]:size-4"
              style={{ backgroundColor: 'color-mix(in srgb, var(--primary) 14%, transparent)' }}
            >
              <s.icon />
            </span>
            <span className="text-sm font-medium text-foreground">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

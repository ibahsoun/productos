import { Plus, MessageSquare } from 'lucide-react';
import type { AiConversation } from '@productos/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ErrorState';
import { relativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

interface ConversationRailProps {
  conversations: AiConversation[];
  loading: boolean;
  error?: boolean;
  onRetry?: () => void;
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
}

/** Left rail: New chat + conversation history (active highlight). */
export function ConversationRail({
  conversations,
  loading,
  error,
  onRetry,
  activeId,
  onSelect,
  onNewChat,
}: ConversationRailProps) {
  return (
    <aside className="hidden w-72 shrink-0 flex-col border-r border-border bg-card/40 md:flex">
      <div className="p-3">
        <Button onClick={onNewChat} className="w-full justify-start">
          <Plus /> New chat
        </Button>
      </div>
      <div className="px-3 pb-1 font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
        History
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2 pt-1">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
        ) : error ? (
          <ErrorState
            title="Couldn’t load chats"
            description="Your conversation history didn’t load."
            onRetry={onRetry}
            className="px-3 py-6"
          />
        ) : conversations.length === 0 ? (
          <p className="px-2 py-3 text-xs text-muted-foreground">No conversations yet.</p>
        ) : (
          conversations.map((c) => {
            const active = c.id === activeId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c.id)}
                aria-current={active}
                className={cn(
                  'group relative flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors',
                  active ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/60',
                )}
              >
                {active && (
                  <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" aria-hidden />
                )}
                <MessageSquare className="mt-0.5 size-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {c.title}
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {relativeTime(c.lastMessageAt)} · {c.messageCount} messages
                  </span>
                </span>
              </button>
            );
          })
        )}
      </nav>
    </aside>
  );
}

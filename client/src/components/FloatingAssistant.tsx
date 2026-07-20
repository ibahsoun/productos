import { useEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowUp, Loader2, MapPin, MessageCircle, Plus, Sparkles, X } from 'lucide-react';
import type { AiConversation, Project } from '@productos/shared';
import { cn } from '@/lib/utils';
import { apiClient } from '@/lib/api-client';
import { Markdown } from '@/components/Markdown';
import { assistantKeys } from '@/features/assistant/api/useAssistant';
import { sendMessage } from '@/features/assistant/lib/sendMessage';
import { projectKeys } from '@/features/projects/api/useProjects';

interface QuickMessage {
  role: 'user' | 'assistant';
  content: string;
}

/** Human label for the current page, e.g. "Dashboard" or "Project: PlantPal". */
function usePageContext(): string {
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  if (pathname === '/') return 'Dashboard';
  const projectMatch = pathname.match(/^\/projects\/([^/]+)/);
  if (projectMatch) {
    const project = queryClient.getQueryData<Project>(projectKeys.detail(projectMatch[1]));
    return project ? `Project: ${project.name}` : 'Project';
  }
  const LABELS: Record<string, string> = {
    '/projects': 'Projects',
    '/tasks': 'Tasks',
    '/roadmaps': 'Roadmaps',
    '/shared': 'Shared Space',
  };
  if (LABELS[pathname]) return LABELS[pathname];
  const seg = pathname.split('/')[1] ?? '';
  const spaced = seg.replace(/-/g, ' ');
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : 'Workspace';
}

/**
 * The always-available AI assistant: a floating pill bar at the bottom of every
 * authenticated screen that opens into a full-height right-side panel. Replies are
 * grounded in the page you're on (the context chip) and conversations also appear in
 * the AI Assistant page's history.
 */
export function FloatingAssistant() {
  const { pathname } = useLocation();
  useParams(); // re-render on param changes so the context chip stays fresh
  const context = usePageContext();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<QuickMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [title, setTitle] = useState<string | null>(null);
  const conversationIdRef = useRef<string | null>(null);
  const barInputRef = useRef<HTMLInputElement>(null);
  const panelInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Follow the stream as it renders.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, open]);

  // ESC closes the panel; opening focuses its input.
  useEffect(() => {
    if (!open) return;
    panelInputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // The dedicated Assistant page has the full experience — hide the bar there.
  if (pathname.startsWith('/assistant')) return null;

  const resetChat = () => {
    conversationIdRef.current = null;
    setMessages([]);
    setTitle(null);
    panelInputRef.current?.focus();
  };

  const send = async () => {
    const content = input.trim();
    if (!content || streaming) return;
    setInput('');
    setOpen(true);
    if (!title) setTitle(content.slice(0, 60));
    setMessages((prev) => [...prev, { role: 'user', content }, { role: 'assistant', content: '' }]);
    setStreaming(true);
    try {
      if (!conversationIdRef.current) {
        const { data } = await apiClient.post<AiConversation>('/assistant/conversations', {
          title: content.slice(0, 60),
        });
        conversationIdRef.current = data.id;
      }
      await sendMessage({
        conversationId: conversationIdRef.current,
        content,
        context,
        history: [],
        onToken: (chunk) =>
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, content: last.content + chunk };
            return next;
          }),
      });
      queryClient.invalidateQueries({ queryKey: assistantKeys.conversations });
    } catch (err) {
      const notice = err instanceof Error ? err.message : 'Something went wrong — try again.';
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        next[next.length - 1] = { ...last, content: last.content || `_${notice}_` };
        return next;
      });
    } finally {
      setStreaming(false);
      (open ? panelInputRef : barInputRef).current?.focus();
    }
  };

  const contextChip = (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
      <MapPin className="size-3" aria-hidden /> {context}
    </span>
  );

  return (
    <>
      {/* Right-side assistant panel */}
      <div
        role="dialog"
        aria-label="AI assistant"
        aria-hidden={!open}
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-[min(100vw,26.5rem)] flex-col border-l border-border bg-card shadow-2xl transition-transform duration-motion-slow ease-motion',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <MessageCircle className="size-4 text-primary" aria-hidden />
          <span className="text-sm font-semibold">AI Assistant</span>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={resetChat}
              aria-label="New chat"
              title="New chat"
              className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Plus className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
              className="rounded p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Conversation title */}
        {title && (
          <div className="border-b border-border px-4 py-2.5">
            <p className="truncate text-sm font-medium">{title}</p>
            <p className="text-[11px] text-muted-foreground">Quick chat · saved to your history</p>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Sparkles className="size-5" />
              </span>
              <p className="max-w-[16rem] text-sm text-muted-foreground">
                Ask anything about{' '}
                {context.toLowerCase().startsWith('project') ? 'this project' : context.toLowerCase()}{' '}
                — features, next steps, pricing, growth…
              </p>
            </div>
          ) : (
            messages.map((m, i) =>
              m.role === 'user' ? (
                <div key={i} className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-sm text-primary-foreground">
                    {m.content}
                  </p>
                </div>
              ) : (
                <div key={i} className="flex justify-start">
                  <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-border bg-background/60 px-3.5 py-2.5 text-sm">
                    {m.content ? (
                      <Markdown content={m.content} />
                    ) : (
                      <Loader2
                        className="size-4 animate-spin text-muted-foreground"
                        aria-label="Thinking"
                      />
                    )}
                  </div>
                </div>
              ),
            )
          )}
        </div>

        {/* Panel input */}
        <div className="border-t border-border px-4 pb-4 pt-2.5">
          <div className="mb-2 flex items-center gap-2">{contextChip}</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-2 rounded-full border border-input bg-background py-1.5 pl-4 pr-1.5 transition-colors focus-within:border-ring"
          >
            <input
              ref={panelInputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${context.replace(/^Project: /, '').toLowerCase()}…`}
              aria-label="Ask the AI assistant"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              disabled={!input.trim() || streaming}
              aria-label="Send"
              className={cn(
                'inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                input.trim() && !streaming
                  ? 'bg-primary text-primary-foreground hover:brightness-110'
                  : 'bg-secondary text-muted-foreground',
              )}
            >
              {streaming ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowUp className="size-4" />
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Floating pill bar (hidden while the panel is open) */}
      {!open && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="fixed bottom-5 left-1/2 z-40 flex w-[min(92vw,34rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card/95 py-1.5 pl-2 pr-1.5 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/80"
        >
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open assistant"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary transition-colors hover:bg-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Sparkles className="size-4" />
          </button>
          <span className="hidden sm:inline-flex">{contextChip}</span>
          <input
            ref={barInputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => messages.length > 0 && setOpen(true)}
            placeholder={`Ask about ${context.replace(/^Project: /, '').toLowerCase()}…`}
            aria-label="Ask the AI assistant"
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            disabled={!input.trim() || streaming}
            aria-label="Send"
            className={cn(
              'inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              input.trim() && !streaming
                ? 'bg-primary text-primary-foreground hover:brightness-110'
                : 'bg-secondary text-muted-foreground',
            )}
          >
            {streaming ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
          </button>
        </form>
      )}
    </>
  );
}

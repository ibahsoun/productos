import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, Check, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import type { Project } from '@productos/shared';
import { cn } from '@/lib/utils';
import { Markdown } from '@/components/Markdown';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCreateFeature } from '../api/useFeatures';
import { useFeatureChat, type ChatTurn, type FeatureSuggestion } from '../api/useProjectAi';
import { getApiErrorMessage } from '@/lib/api-error';

interface ChatItem extends ChatTurn {
  id: string;
  /** AI-proposed features attached to an assistant reply (suggestion chips). */
  features?: FeatureSuggestion[];
  /** Set when the API call for this turn failed — rendered as a muted notice. */
  error?: string;
}

let nextId = 0;
const uid = () => `msg_${++nextId}`;

/**
 * The product copilot: a compact, collapsible chat panel for feeding new feature
 * ideas. Conversation state is local (not persisted); accepted ideas are added
 * to the pipeline via POST /features with source `chatbot`.
 */
export function FeatureCopilot({ project }: { project: Project }) {
  const [open, setOpen] = useState(true);
  const [items, setItems] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [added, setAdded] = useState<Set<string>>(new Set());
  const chat = useFeatureChat(project.id);
  const createFeature = useCreateFeature(project.id);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the newest turn in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [items, chat.isPending]);

  const send = () => {
    const text = input.trim();
    if (!text || chat.isPending) return;
    setInput('');
    const userItem: ChatItem = { id: uid(), role: 'user', content: text };
    setItems((prev) => [...prev, userItem]);
    const history: ChatTurn[] = [...items, userItem]
      .filter((m) => !m.error)
      .map(({ role, content }) => ({ role, content }));
    chat.mutate(history, {
      onSuccess: ({ reply, features }) =>
        setItems((prev) => [
          ...prev,
          { id: uid(), role: 'assistant', content: reply, features },
        ]),
      onError: (err) =>
        setItems((prev) => [
          ...prev,
          { id: uid(), role: 'assistant', content: '', error: getApiErrorMessage(err) },
        ]),
    });
  };

  const addFeature = (key: string, suggestion: FeatureSuggestion) => {
    createFeature.mutate(
      { title: suggestion.title, description: suggestion.description, source: 'chatbot' },
      { onSuccess: () => setAdded((prev) => new Set(prev).add(key)) },
    );
  };

  return (
    <Card className="relative overflow-hidden hover:translate-y-0 hover:shadow-none">
      <div className="pointer-events-none absolute inset-0 bg-ai-glow opacity-70" aria-hidden />
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="relative flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
      >
        <span className="flex items-center gap-2.5">
          <span
            className="flex size-7 items-center justify-center rounded-full text-primary [&_svg]:size-4"
            style={{ backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)' }}
            aria-hidden
          >
            <Bot />
          </span>
          <span>
            <span className="block text-sm font-semibold">Feature copilot</span>
            <span className="block text-xs text-muted-foreground">
              Describe an idea — I’ll turn it into features you can add to the pipeline.
            </span>
          </span>
        </span>
        {open ? (
          <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        )}
      </button>

      {open && (
        <div className="relative border-t border-border">
          <div ref={scrollRef} className="max-h-72 space-y-4 overflow-y-auto px-5 py-4">
            {items.length === 0 && !chat.isPending ? (
              <p className="py-2 text-center text-xs text-muted-foreground">
                Try “Users keep asking for a way to export their data” — concrete ideas come back
                as one-click features.
              </p>
            ) : (
              items.map((item) => (
                <ChatRow
                  key={item.id}
                  item={item}
                  added={added}
                  addPending={createFeature.isPending}
                  onAdd={addFeature}
                />
              ))
            )}
            {chat.isPending && <TypingDots />}
          </div>

          <div className="flex items-end gap-2 border-t border-border px-5 py-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              placeholder="Describe a feature idea…"
              aria-label="Describe a feature idea"
              className="max-h-32 flex-1 resize-none rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
            />
            <button
              type="button"
              onClick={send}
              disabled={chat.isPending || input.trim() === ''}
              aria-label="Send message"
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded bg-primary text-primary-foreground transition-[filter,opacity] [&_svg]:size-4',
                'hover:brightness-110 disabled:opacity-40',
              )}
            >
              <ArrowUp />
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

function ChatRow({
  item,
  added,
  addPending,
  onAdd,
}: {
  item: ChatItem;
  added: Set<string>;
  addPending: boolean;
  onAdd: (key: string, suggestion: FeatureSuggestion) => void;
}) {
  if (item.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-lg rounded-tr-sm border border-border bg-accent px-3 py-2 text-sm text-foreground">
          {item.content}
        </div>
      </div>
    );
  }

  if (item.error) {
    return (
      <div className="flex">
        <div className="max-w-[85%] rounded-lg rounded-tl-sm border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
          {item.error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex">
        <div className="min-w-0 max-w-[85%]">
          <Markdown content={item.content} />
        </div>
      </div>
      {item.features && item.features.length > 0 && (
        <ul className="space-y-1.5 pl-1">
          {item.features.map((suggestion, i) => {
            const key = `${item.id}:${i}`;
            const isAdded = added.has(key);
            return (
              <li
                key={key}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-card/60 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{suggestion.title}</p>
                  {suggestion.description && (
                    <p className="truncate text-xs text-muted-foreground">
                      {suggestion.description}
                    </p>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isAdded || addPending}
                  onClick={() => onAdd(key, suggestion)}
                >
                  {isAdded ? <Check /> : <Plus />}
                  {isAdded ? 'Added' : 'Add'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1" aria-label="Copilot is thinking">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  );
}

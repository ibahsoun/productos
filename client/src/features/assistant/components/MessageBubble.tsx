import { Sparkles } from 'lucide-react';
import type { AiMessage } from '@productos/shared';
import { Avatar } from '@/components/ui/avatar';
import { Markdown } from '@/components/Markdown';

interface MessageBubbleProps {
  message: AiMessage;
  userName: string;
  /** True while this assistant message is still streaming (content may be empty). */
  streaming?: boolean;
}

/** One chat turn. User = plain text bubble; assistant = markdown with an AI avatar. */
export function MessageBubble({ message, userName, streaming }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end gap-3">
        <div className="max-w-[80%] whitespace-pre-wrap rounded-lg rounded-tr-sm border border-border bg-accent px-3.5 py-2.5 text-sm text-foreground">
          {message.content}
        </div>
        <Avatar name={userName} className="mt-0.5 size-7" />
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <span
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-primary [&_svg]:size-4"
        style={{ backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)' }}
        aria-hidden
      >
        <Sparkles />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        {message.content ? (
          <Markdown content={message.content} />
        ) : streaming ? (
          <TypingDots />
        ) : null}
        {streaming && message.content && (
          <span className="ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 animate-pulse bg-primary align-middle" aria-hidden />
        )}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1" aria-label="Assistant is typing">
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

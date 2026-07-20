import { useEffect, useRef, useState } from 'react';
import { currentUser } from '@/data';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ErrorState';
import { useConversations, useConversationMessages } from './api/useAssistant';
import { useCreateConversation, useSendMessage } from './api/useAssistantMutations';
import { titleFor } from './lib/mockReplies';
import { ConversationRail } from './components/ConversationRail';
import { MessageBubble } from './components/MessageBubble';
import { SuggestionChips } from './components/SuggestionChips';
import { Composer } from './components/Composer';

export function AssistantPage() {
  const conversations = useConversations();
  const [activeId, setActiveId] = useState<string | null>(null);
  const messages = useConversationMessages(activeId ?? '');
  const createConversation = useCreateConversation();
  const sendMessage = useSendMessage();

  const streaming = sendMessage.isPending;
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep the latest turn in view as messages arrive / stream.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.data, activeId]);

  const handleSend = async (text: string) => {
    let conversationId = activeId;
    if (!conversationId) {
      const conv = await createConversation.mutateAsync(titleFor(text));
      conversationId = conv.id;
      setActiveId(conversationId);
    }
    sendMessage.mutate({ conversationId, content: text });
  };

  const list = messages.data ?? [];

  return (
    <div className="flex h-full">
      <ConversationRail
        conversations={conversations.data ?? []}
        loading={conversations.isLoading}
        error={conversations.isError}
        onRetry={() => conversations.refetch()}
        activeId={activeId}
        onSelect={(id) => setActiveId(id)}
        onNewChat={() => setActiveId(null)}
      />

      <section className="relative flex min-w-0 flex-1 flex-col">
        {/* Persistent, subtle AI glow so the surface reads as "powered on" (§6). */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-ai-glow opacity-40" aria-hidden />

        <div ref={scrollRef} className="relative flex-1 overflow-y-auto">
          {activeId === null ? (
            <SuggestionChips onPick={handleSend} />
          ) : messages.isLoading ? (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-7 shrink-0 rounded-full" />
                  <Skeleton className="h-16 flex-1" />
                </div>
              ))}
            </div>
          ) : messages.isError ? (
            <div className="mx-auto max-w-3xl px-4 py-10">
              <ErrorState
                title="Couldn’t load this conversation"
                onRetry={() => messages.refetch()}
              />
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
              {list.map((message, i) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  userName={currentUser.name}
                  streaming={streaming && i === list.length - 1 && message.role === 'assistant'}
                />
              ))}
            </div>
          )}
        </div>

        <Composer onSend={handleSend} disabled={streaming} />
      </section>
    </div>
  );
}

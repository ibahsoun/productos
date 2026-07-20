import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AiConversation, AiMessage } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { assistantKeys } from './useAssistant';
import { sendMessage } from '../lib/sendMessage';

/**
 * Assistant write path — now backed by the real API. Creating a conversation and sending
 * a message both hit NestJS; the chat reply streams token-by-token via `sendMessage`. The
 * UX stays optimistic (the user message + a growing assistant message appear immediately),
 * then we invalidate so the cache reconciles with the persisted DB rows on completion.
 */

/** Create a new conversation (used by "New chat" and the first message of a fresh thread). */
export function useCreateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (title?: string): Promise<AiConversation> => {
      const { data } = await apiClient.post<AiConversation>('/assistant/conversations', { title });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assistantKeys.conversations });
    },
  });
}

export interface SendMessageVars {
  conversationId: string;
  content: string;
}

/** Append a user message and stream the assistant reply; the server persists both. */
export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ conversationId, content }: SendMessageVars) => {
      const messagesKey = assistantKeys.messages(conversationId);
      const setMessages = (updater: (prev: AiMessage[]) => AiMessage[]) =>
        queryClient.setQueryData<AiMessage[]>(messagesKey, (prev) => updater(prev ?? []));

      // Optimistic temp rows — replaced by the real persisted rows on invalidate.
      const stamp = new Date().toISOString();
      const tempUserId = `tmp_user_${stamp}`;
      const tempAssistantId = `tmp_assistant_${stamp}`;

      const history = queryClient.getQueryData<AiMessage[]>(messagesKey) ?? [];

      setMessages((prev) => [
        ...prev,
        { id: tempUserId, conversationId, role: 'user', content, createdAt: stamp },
        { id: tempAssistantId, conversationId, role: 'assistant', content: '', createdAt: stamp },
      ]);

      // Stream the reply: each token grows the optimistic assistant message.
      let assembled = '';
      const reply = await sendMessage({
        conversationId,
        content,
        history,
        onToken: (chunk) => {
          assembled += chunk;
          setMessages((prev) =>
            prev.map((m) => (m.id === tempAssistantId ? { ...m, content: assembled } : m)),
          );
        },
      });

      setMessages((prev) =>
        prev.map((m) => (m.id === tempAssistantId ? { ...m, content: reply } : m)),
      );
      return reply;
    },
    onSettled: (_data, _err, { conversationId }) => {
      // Reconcile optimistic temp rows with the persisted ones, and refresh the rail.
      queryClient.invalidateQueries({ queryKey: assistantKeys.messages(conversationId) });
      queryClient.invalidateQueries({ queryKey: assistantKeys.conversations });
    },
  });
}

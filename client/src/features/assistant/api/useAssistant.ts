import { useQuery } from '@tanstack/react-query';
import type { AiConversation, AiMessage } from '@productos/shared';
import { apiClient } from '@/lib/api-client';

export const assistantKeys = {
  conversations: ['assistant', 'conversations'] as const,
  messages: (conversationId: string) =>
    ['assistant', 'conversations', conversationId, 'messages'] as const,
};

/** The signed-in user's conversations (workspace + user scoped server-side). */
export function useConversations() {
  return useQuery({
    queryKey: assistantKeys.conversations,
    queryFn: async () => {
      const { data } = await apiClient.get<AiConversation[]>('/assistant/conversations');
      return data;
    },
  });
}

/** Messages for one conversation, ordered oldest → newest. */
export function useConversationMessages(conversationId: string) {
  return useQuery({
    queryKey: assistantKeys.messages(conversationId),
    queryFn: async () => {
      const { data } = await apiClient.get<AiMessage[]>(
        `/assistant/conversations/${conversationId}/messages`,
      );
      return data;
    },
    enabled: Boolean(conversationId),
  });
}

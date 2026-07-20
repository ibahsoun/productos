import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

/** One AI-proposed feature idea (not persisted until the user adds it). */
export interface FeatureSuggestion {
  title: string;
  description?: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface FeatureChatResponse {
  reply: string;
  features: FeatureSuggestion[];
}

/**
 * POST /projects/:id/ai/suggest-features → 5-8 new feature ideas from the model.
 * 503 (ANTHROPIC_API_KEY unset) surfaces as a friendly config-hint toast.
 */
export function useSuggestFeatures(projectId: string) {
  const toast = useToast();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<{ suggestions: FeatureSuggestion[] }>(
        `/projects/${projectId}/ai/suggest-features`,
        {},
      );
      return data.suggestions;
    },
    onError: (err) => toast.error('Couldn’t suggest features', getApiErrorMessage(err)),
  });
}

/** POST /projects/:id/ai/bundle-split → markdown proposal for pricing/app bundles. */
export function useBundleSplit(projectId: string) {
  const toast = useToast();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<{ markdown: string }>(
        `/projects/${projectId}/ai/bundle-split`,
        {},
      );
      return data.markdown;
    },
    onError: (err) => toast.error('Couldn’t generate a bundle split', getApiErrorMessage(err)),
  });
}

export interface GrowthTipsInput {
  /** How many users have joined so far — anchors the tactics to real traction. */
  usersJoined?: number;
  notes?: string;
}

/**
 * POST /projects/:id/ai/growth-tips → markdown with referral rewards, early-bird
 * deals and collaboration ideas tailored to the project's features and traction.
 */
export function useGrowthTips(projectId: string) {
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: GrowthTipsInput) => {
      const { data } = await apiClient.post<{ markdown: string }>(
        `/projects/${projectId}/ai/growth-tips`,
        input,
      );
      return data.markdown;
    },
    onError: (err) => toast.error('Couldn’t generate growth tips', getApiErrorMessage(err)),
  });
}

/**
 * POST /projects/:id/ai/feature-chat — product-copilot turn. Nothing is persisted;
 * the caller adds accepted `features` via the features API.
 */
export function useFeatureChat(projectId: string) {
  const toast = useToast();
  return useMutation({
    mutationFn: async (messages: ChatTurn[]) => {
      const { data } = await apiClient.post<FeatureChatResponse>(
        `/projects/${projectId}/ai/feature-chat`,
        { messages },
      );
      return data;
    },
    onError: (err) => toast.error('Copilot couldn’t reply', getApiErrorMessage(err)),
  });
}

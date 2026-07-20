import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MarketingItem, MarketingKind } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const marketingKeys = {
  all: ['marketing'] as const,
  list: (projectId: string) => ['marketing', projectId] as const,
};

/** Marketing items of one project — campaigns, collaborations and growth offers. */
export function useMarketingItems(projectId: string) {
  return useQuery({
    queryKey: marketingKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<MarketingItem[]>(`/projects/${projectId}/marketing`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when creating a marketing item (server fills id/timestamps). */
export type CreateMarketingItemInput = Partial<
  Omit<MarketingItem, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>
> & { title: string; kind: MarketingKind };

export type UpdateMarketingItemInput = {
  id: string;
  patch: Partial<Omit<MarketingItem, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>>;
};

export function useCreateMarketingItem(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateMarketingItemInput) => {
      const { data } = await apiClient.post<MarketingItem>(
        `/projects/${projectId}/marketing`,
        input,
      );
      return data;
    },
    onSuccess: (item) => {
      queryClient.invalidateQueries({ queryKey: marketingKeys.list(projectId) });
      toast.success('Marketing item added', item.title);
    },
    onError: (err) => toast.error('Couldn’t add marketing item', getApiErrorMessage(err)),
  });
}

export function useUpdateMarketingItem(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateMarketingItemInput) => {
      const { data } = await apiClient.patch<MarketingItem>(
        `/projects/${projectId}/marketing/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (item) => {
      queryClient.invalidateQueries({ queryKey: marketingKeys.list(projectId) });
      toast.success('Marketing item updated', item.title);
    },
    onError: (err) => toast.error('Couldn’t update marketing item', getApiErrorMessage(err)),
  });
}

export function useDeleteMarketingItem(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/marketing/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: marketingKeys.list(projectId) });
      toast.success('Marketing item deleted');
    },
    onError: (err) => toast.error('Couldn’t delete marketing item', getApiErrorMessage(err)),
  });
}

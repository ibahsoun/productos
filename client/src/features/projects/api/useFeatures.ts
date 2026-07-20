import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Feature } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const featureKeys = {
  all: ['features'] as const,
  list: (projectId: string) => ['features', projectId] as const,
};

/** Features of one project (server sorts by order, createdAt). */
export function useFeatures(projectId: string) {
  return useQuery({
    queryKey: featureKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<Feature[]>(`/projects/${projectId}/features`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when creating a feature (server fills id/order/timestamps). */
export type CreateFeatureInput = Partial<
  Omit<Feature, 'id' | 'projectId' | 'order' | 'createdAt' | 'updatedAt'>
> & { title: string };

export type UpdateFeatureInput = {
  id: string;
  patch: Partial<Omit<Feature, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>>;
};

export function useCreateFeature(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateFeatureInput) => {
      const { data } = await apiClient.post<Feature>(`/projects/${projectId}/features`, input);
      return data;
    },
    onSuccess: (feature) => {
      queryClient.invalidateQueries({ queryKey: featureKeys.list(projectId) });
      toast.success('Feature added', feature.title);
    },
    onError: (err) => toast.error('Couldn’t add feature', getApiErrorMessage(err)),
  });
}

export function useUpdateFeature(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateFeatureInput) => {
      const { data } = await apiClient.patch<Feature>(
        `/projects/${projectId}/features/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (feature) => {
      queryClient.invalidateQueries({ queryKey: featureKeys.list(projectId) });
      toast.success('Feature updated', feature.title);
    },
    onError: (err) => toast.error('Couldn’t update feature', getApiErrorMessage(err)),
  });
}

export function useDeleteFeature(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/features/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: featureKeys.list(projectId) });
      toast.success('Feature deleted');
    },
    onError: (err) => toast.error('Couldn’t delete feature', getApiErrorMessage(err)),
  });
}

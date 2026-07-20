import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Competitor } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const competitorKeys = {
  all: ['competitors'] as const,
  list: (projectId: string) => ['competitors', projectId] as const,
};

/** Competitors tracked for one project (server sorts by createdAt). */
export function useCompetitors(projectId: string) {
  return useQuery({
    queryKey: competitorKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<Competitor[]>(`/projects/${projectId}/competitors`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when creating a competitor (server fills id/timestamps). */
export type CreateCompetitorInput = Partial<
  Omit<Competitor, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>
> & { name: string };

export type UpdateCompetitorInput = {
  id: string;
  patch: Partial<Omit<Competitor, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>>;
};

export function useCreateCompetitor(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateCompetitorInput) => {
      const { data } = await apiClient.post<Competitor>(
        `/projects/${projectId}/competitors`,
        input,
      );
      return data;
    },
    onSuccess: (competitor) => {
      queryClient.invalidateQueries({ queryKey: competitorKeys.list(projectId) });
      toast.success('Competitor added', competitor.name);
    },
    onError: (err) => toast.error('Couldn’t add competitor', getApiErrorMessage(err)),
  });
}

export function useUpdateCompetitor(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateCompetitorInput) => {
      const { data } = await apiClient.patch<Competitor>(
        `/projects/${projectId}/competitors/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (competitor) => {
      queryClient.invalidateQueries({ queryKey: competitorKeys.list(projectId) });
      toast.success('Competitor updated', competitor.name);
    },
    onError: (err) => toast.error('Couldn’t update competitor', getApiErrorMessage(err)),
  });
}

export function useDeleteCompetitor(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/competitors/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: competitorKeys.list(projectId) });
      toast.success('Competitor removed');
    },
    onError: (err) => toast.error('Couldn’t remove competitor', getApiErrorMessage(err)),
  });
}

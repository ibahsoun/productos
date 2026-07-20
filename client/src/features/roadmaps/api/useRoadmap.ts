import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RoadmapItem } from '@productos/shared';
import { apiClient } from '@/lib/api-client';

export const roadmapKeys = {
  all: ['roadmap'] as const,
  list: () => ['roadmap'] as const,
  detail: (id: string) => ['roadmap', id] as const,
};

/** Workspace roadmap items (filtered server-side by the JWT workspace). */
export function useRoadmapItems() {
  return useQuery({
    queryKey: roadmapKeys.list(),
    queryFn: async () => {
      const { data } = await apiClient.get<RoadmapItem[]>('/roadmaps');
      return data;
    },
  });
}

/** A single roadmap item by id. Returns `null` on 404 (preserving the mock contract). */
export function useRoadmapItem(id: string) {
  return useQuery({
    queryKey: roadmapKeys.detail(id),
    queryFn: async () => {
      try {
        const { data } = await apiClient.get<RoadmapItem>(`/roadmaps/${id}`);
        return data;
      } catch (err) {
        if (isNotFound(err)) return null;
        throw err;
      }
    },
    enabled: Boolean(id),
  });
}

/** Fields accepted when creating a roadmap item (server fills id/timestamps). */
export type CreateRoadmapInput = Omit<RoadmapItem, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateRoadmapInput = { id: string; patch: Partial<CreateRoadmapInput> };

export function useCreateRoadmapItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateRoadmapInput) => {
      const { data } = await apiClient.post<RoadmapItem>('/roadmaps', input);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roadmapKeys.all });
    },
  });
}

export function useUpdateRoadmapItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateRoadmapInput) => {
      const { data } = await apiClient.patch<RoadmapItem>(`/roadmaps/${id}`, patch);
      return data;
    },
    onSuccess: (item) => {
      queryClient.setQueryData(roadmapKeys.detail(item.id), item);
      queryClient.invalidateQueries({ queryKey: roadmapKeys.all });
    },
  });
}

export function useDeleteRoadmapItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/roadmaps/${id}`);
      return id;
    },
    onSuccess: (id) => {
      queryClient.removeQueries({ queryKey: roadmapKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: roadmapKeys.all });
    },
  });
}

/** True when an axios error carries an HTTP 404. */
function isNotFound(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'response' in err &&
    (err as { response?: { status?: number } }).response?.status === 404
  );
}

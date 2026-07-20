import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BetaWave, Feature, FeedbackEntry } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const waveKeys = {
  all: ['waves'] as const,
  list: (projectId: string) => ['waves', projectId] as const,
};

export const feedbackKeys = {
  all: ['feedback'] as const,
  list: (projectId: string, waveId?: string) => ['feedback', projectId, { waveId }] as const,
};

/** Beta/rollout waves of a project, sorted server-side by order. */
export function useWaves(projectId: string) {
  return useQuery({
    queryKey: waveKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<BetaWave[]>(`/projects/${projectId}/waves`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** The project's features — used by the wave dialog to pick features under test. */
export function useProjectFeatures(projectId: string) {
  return useQuery({
    queryKey: ['features', projectId, {}] as const,
    queryFn: async () => {
      const { data } = await apiClient.get<Feature[]>(`/projects/${projectId}/features`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Feedback entries — all waves of the project, or one wave when `waveId` is given. */
export function useWaveFeedback(projectId: string, waveId?: string) {
  return useQuery({
    queryKey: feedbackKeys.list(projectId, waveId),
    queryFn: async () => {
      const { data } = await apiClient.get<FeedbackEntry[]>(`/projects/${projectId}/feedback`, {
        params: waveId ? { waveId } : undefined,
      });
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when creating a wave (server assigns token/order/status). */
export type CreateWaveInput = Pick<BetaWave, 'name'> &
  Partial<Pick<BetaWave, 'phase' | 'notes' | 'featureIds'>>;
export type UpdateWaveInput = {
  id: string;
  patch: Partial<Pick<BetaWave, 'name' | 'phase' | 'status' | 'notes' | 'featureIds'>>;
};

export function useCreateWave(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateWaveInput) => {
      const { data } = await apiClient.post<BetaWave>(`/projects/${projectId}/waves`, input);
      return data;
    },
    onSuccess: (wave) => {
      queryClient.invalidateQueries({ queryKey: waveKeys.list(projectId) });
      toast.success('Wave created', wave.name);
    },
    onError: (err) => toast.error('Couldn’t create wave', getApiErrorMessage(err)),
  });
}

export function useUpdateWave(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateWaveInput) => {
      const { data } = await apiClient.patch<BetaWave>(
        `/projects/${projectId}/waves/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (wave) => {
      queryClient.invalidateQueries({ queryKey: waveKeys.list(projectId) });
      toast.success('Wave updated', wave.name);
    },
    onError: (err) => toast.error('Couldn’t update wave', getApiErrorMessage(err)),
  });
}

export function useDeleteWave(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/waves/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: waveKeys.list(projectId) });
      queryClient.invalidateQueries({ queryKey: [feedbackKeys.all[0], projectId] });
      toast.success('Wave deleted');
    },
    onError: (err) => toast.error('Couldn’t delete wave', getApiErrorMessage(err)),
  });
}

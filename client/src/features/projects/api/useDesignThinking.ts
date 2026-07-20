import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { DesignThinkingNote, DesignThinkingStep } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const designThinkingKeys = {
  all: ['design-thinking'] as const,
  list: (projectId: string) => ['design-thinking', projectId] as const,
};

/**
 * The five design-thinking notes of a project. The server always returns all 5 steps
 * in canonical order (empathize → define → ideate → prototype → test), synthesizing
 * defaults for steps that haven't been saved yet.
 */
export function useDesignThinking(projectId: string) {
  return useQuery({
    queryKey: designThinkingKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<DesignThinkingNote[]>(
        `/projects/${projectId}/design-thinking`,
      );
      return data;
    },
    enabled: Boolean(projectId),
  });
}

export interface UpdateDesignThinkingInput {
  step: DesignThinkingStep;
  patch: { notes?: string; completed?: boolean };
}

/** Upsert notes/completion for one step (PATCH by step key). */
export function useUpdateDesignThinkingStep(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ step, patch }: UpdateDesignThinkingInput) => {
      const { data } = await apiClient.patch<DesignThinkingNote>(
        `/projects/${projectId}/design-thinking/${step}`,
        patch,
      );
      return data;
    },
    onSuccess: (note, { patch }) => {
      // Replace the step in the cached list so the UI reflects the server row immediately.
      queryClient.setQueryData<DesignThinkingNote[]>(designThinkingKeys.list(projectId), (prev) =>
        prev?.map((n) => (n.step === note.step ? note : n)),
      );
      queryClient.invalidateQueries({ queryKey: designThinkingKeys.list(projectId) });
      if (patch.completed !== undefined) {
        toast.success(patch.completed ? 'Step completed' : 'Step reopened', stepLabel(note.step));
      } else {
        toast.success('Notes saved', stepLabel(note.step));
      }
    },
    onError: (err) => toast.error('Couldn’t save step', getApiErrorMessage(err)),
  });
}

function stepLabel(step: DesignThinkingStep): string {
  return step.charAt(0).toUpperCase() + step.slice(1);
}

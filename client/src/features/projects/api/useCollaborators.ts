import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Collaborator } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const collaboratorKeys = {
  all: ['collaborators'] as const,
  list: (projectId: string) => ['collaborators', projectId] as const,
};

/** People invited to help build the project, with their compensation terms. */
export function useCollaborators(projectId: string) {
  return useQuery({
    queryKey: collaboratorKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<Collaborator[]>(
        `/projects/${projectId}/collaborators`,
      );
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when inviting a collaborator (server assigns status + inviteToken). */
export type CreateCollaboratorInput = Pick<
  Collaborator,
  'name' | 'email' | 'role' | 'compensation'
> &
  Partial<Pick<Collaborator, 'equityPercent' | 'stipendAmount' | 'notes'>>;
export type UpdateCollaboratorInput = {
  id: string;
  patch: Partial<CreateCollaboratorInput & Pick<Collaborator, 'status'>>;
};

export function useCreateCollaborator(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateCollaboratorInput) => {
      const { data } = await apiClient.post<Collaborator>(
        `/projects/${projectId}/collaborators`,
        input,
      );
      return data;
    },
    onSuccess: (collaborator) => {
      queryClient.invalidateQueries({ queryKey: collaboratorKeys.list(projectId) });
      toast.success('Collaborator invited', `Share the invite link with ${collaborator.name}.`);
    },
    onError: (err) => toast.error('Couldn’t invite collaborator', getApiErrorMessage(err)),
  });
}

export function useUpdateCollaborator(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateCollaboratorInput) => {
      const { data } = await apiClient.patch<Collaborator>(
        `/projects/${projectId}/collaborators/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (collaborator) => {
      queryClient.invalidateQueries({ queryKey: collaboratorKeys.list(projectId) });
      toast.success('Collaborator updated', collaborator.name);
    },
    onError: (err) => toast.error('Couldn’t update collaborator', getApiErrorMessage(err)),
  });
}

export function useDeleteCollaborator(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/collaborators/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: collaboratorKeys.list(projectId) });
      toast.success('Collaborator removed');
    },
    onError: (err) => toast.error('Couldn’t remove collaborator', getApiErrorMessage(err)),
  });
}

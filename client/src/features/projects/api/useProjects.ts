import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Project } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export interface ProjectFilters {
  productId?: string;
}

export const projectKeys = {
  all: ['projects'] as const,
  list: (filters: ProjectFilters) => ['projects', filters] as const,
  detail: (id: string) => ['projects', id] as const,
};

/** Projects, optionally scoped to a product (filtered server-side by the JWT workspace). */
export function useProjects(filters: ProjectFilters = {}) {
  return useQuery({
    queryKey: projectKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<Project[]>('/projects', {
        params: filters.productId ? { productId: filters.productId } : undefined,
      });
      return data;
    },
  });
}

/** A single project by id. Returns `null` on 404 (preserving the mock contract). */
export function useProject(id: string) {
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: async () => {
      try {
        const { data } = await apiClient.get<Project>(`/projects/${id}`);
        return data;
      } catch (err) {
        if (isNotFound(err)) return null;
        throw err;
      }
    },
    enabled: Boolean(id),
  });
}

/** Fields accepted when creating a project (server fills id/timestamps). */
export type CreateProjectInput = Omit<Project, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateProjectInput = { id: string; patch: Partial<CreateProjectInput> };

export function useCreateProject() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateProjectInput) => {
      const { data } = await apiClient.post<Project>('/projects', input);
      return data;
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success('Project created', project.name);
    },
    onError: (err) => toast.error('Couldn’t create project', getApiErrorMessage(err)),
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateProjectInput) => {
      const { data } = await apiClient.patch<Project>(`/projects/${id}`, patch);
      return data;
    },
    onSuccess: (project) => {
      queryClient.setQueryData(projectKeys.detail(project.id), project);
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success('Project updated', project.name);
    },
    onError: (err) => toast.error('Couldn’t update project', getApiErrorMessage(err)),
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${id}`);
      return id;
    },
    onSuccess: (id) => {
      queryClient.removeQueries({ queryKey: projectKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success('Project deleted');
    },
    onError: (err) => toast.error('Couldn’t delete project', getApiErrorMessage(err)),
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

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EnvironmentKind, ProjectEnvironment } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const environmentKeys = {
  all: ['environments'] as const,
  list: (projectId: string) => ['environments', projectId] as const,
};

/** Display labels for environment kinds (canonical order = ENVIRONMENT_KINDS). */
export const ENVIRONMENT_KIND_LABELS: Record<EnvironmentKind, string> = {
  testing: 'Testing',
  dev: 'DEV',
  uat: 'UAT',
  prod: 'PROD',
};

/** The deployed environments of a project (testing / DEV / UAT / PROD links + creds). */
export function useEnvironments(projectId: string) {
  return useQuery({
    queryKey: environmentKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<ProjectEnvironment[]>(
        `/projects/${projectId}/environments`,
      );
      return data;
    },
    enabled: Boolean(projectId),
  });
}

export interface UpsertEnvironmentInput {
  kind: EnvironmentKind;
  url: string;
  username?: string;
  password?: string;
  notes?: string;
}

export function useUpsertEnvironment(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ kind, ...body }: UpsertEnvironmentInput) => {
      const { data } = await apiClient.put<ProjectEnvironment>(
        `/projects/${projectId}/environments/${kind}`,
        body,
      );
      return data;
    },
    onSuccess: (env) => {
      queryClient.invalidateQueries({ queryKey: environmentKeys.list(projectId) });
      toast.success('Environment saved', ENVIRONMENT_KIND_LABELS[env.kind]);
    },
    onError: (err) => toast.error('Couldn’t save environment', getApiErrorMessage(err)),
  });
}

export function useDeleteEnvironment(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (kind: EnvironmentKind) => {
      await apiClient.delete(`/projects/${projectId}/environments/${kind}`);
      return kind;
    },
    onSuccess: (kind) => {
      queryClient.invalidateQueries({ queryKey: environmentKeys.list(projectId) });
      toast.success('Environment removed', ENVIRONMENT_KIND_LABELS[kind]);
    },
    onError: (err) => toast.error('Couldn’t remove environment', getApiErrorMessage(err)),
  });
}

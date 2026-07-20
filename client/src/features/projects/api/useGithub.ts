import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';
import { taskKeys } from '@/features/tasks/api/useTasks';

export interface GithubIntegrationView {
  projectId: string;
  repoOwner: string;
  repoName: string;
  branch: string | null;
  filePath: string;
  hasToken: boolean;
  lastSyncedAt: string | null;
  lastSyncNote: string | null;
  lastSyncError: string | null;
}

export interface GithubStatus {
  linked: boolean;
  integration: GithubIntegrationView | null;
}

export interface GithubSyncResult {
  status: 'synced' | 'up_to_date';
  createdCount: number;
  createdTitles: string[];
  note: string;
}

export interface LinkGithubInput {
  repoOwner: string;
  repoName: string;
  branch?: string;
  filePath?: string;
  token?: string;
}

export const githubKeys = {
  status: (projectId: string) => ['github', projectId] as const,
};

/** Whether (and how) this project is linked to a GitHub requirements file. */
export function useGithubStatus(projectId: string) {
  return useQuery({
    queryKey: githubKeys.status(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<GithubStatus>(`/projects/${projectId}/github`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

export function useLinkGithub(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: LinkGithubInput) => {
      const { data } = await apiClient.post<GithubIntegrationView>(
        `/projects/${projectId}/github`,
        input,
      );
      return data;
    },
    onSuccess: (integration) => {
      queryClient.invalidateQueries({ queryKey: githubKeys.status(projectId) });
      toast.success('Repo linked', `${integration.repoOwner}/${integration.repoName}`);
    },
    onError: (err) => toast.error('Couldn’t link repo', getApiErrorMessage(err)),
  });
}

export function useUnlinkGithub(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/projects/${projectId}/github`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: githubKeys.status(projectId) });
      toast.success('Repo unlinked', 'Generated tasks were kept.');
    },
    onError: (err) => toast.error('Couldn’t unlink repo', getApiErrorMessage(err)),
  });
}

/** Fetch the requirements file now; new tasks appear on the board when it changed. */
export function useSyncGithub(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input?: { force?: boolean }) => {
      const { data } = await apiClient.post<GithubSyncResult>(
        `/projects/${projectId}/github/sync`,
        input ?? {},
      );
      return data;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: githubKeys.status(projectId) });
      if (result.createdCount > 0) {
        queryClient.invalidateQueries({ queryKey: taskKeys.all });
      }
      toast.success(result.status === 'synced' ? 'Synced' : 'Already up to date', result.note);
    },
    onError: (err) => toast.error('Sync failed', getApiErrorMessage(err)),
  });
}

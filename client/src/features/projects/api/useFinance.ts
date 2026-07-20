import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FinanceEntry, FinanceKind } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const financeKeys = {
  all: ['finance'] as const,
  list: (projectId: string) => ['finance', projectId] as const,
};

/** Finance entries of one project — monthly investments, revenue and expenses (month asc). */
export function useFinanceEntries(projectId: string) {
  return useQuery({
    queryKey: financeKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<FinanceEntry[]>(`/projects/${projectId}/finance`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when creating a finance entry (server fills id/timestamps). */
export type CreateFinanceEntryInput = Partial<
  Omit<FinanceEntry, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>
> & { month: string; kind: FinanceKind; amount: number };

export type UpdateFinanceEntryInput = {
  id: string;
  patch: Partial<Omit<FinanceEntry, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>>;
};

export function useCreateFinanceEntry(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateFinanceEntryInput) => {
      const { data } = await apiClient.post<FinanceEntry>(
        `/projects/${projectId}/finance`,
        input,
      );
      return data;
    },
    onSuccess: (entry) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.list(projectId) });
      toast.success('Finance entry added', `$${entry.amount.toLocaleString()} · ${entry.month}`);
    },
    onError: (err) => toast.error('Couldn’t add finance entry', getApiErrorMessage(err)),
  });
}

export function useUpdateFinanceEntry(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateFinanceEntryInput) => {
      const { data } = await apiClient.patch<FinanceEntry>(
        `/projects/${projectId}/finance/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (entry) => {
      queryClient.invalidateQueries({ queryKey: financeKeys.list(projectId) });
      toast.success('Finance entry updated', `$${entry.amount.toLocaleString()} · ${entry.month}`);
    },
    onError: (err) => toast.error('Couldn’t update finance entry', getApiErrorMessage(err)),
  });
}

export function useDeleteFinanceEntry(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/finance/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: financeKeys.list(projectId) });
      toast.success('Finance entry deleted');
    },
    onError: (err) => toast.error('Couldn’t delete finance entry', getApiErrorMessage(err)),
  });
}

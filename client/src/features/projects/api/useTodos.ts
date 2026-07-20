import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProjectTodo } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const todoKeys = {
  all: ['todos'] as const,
  list: (projectId: string) => ['todos', projectId] as const,
};

/** The lightweight checklist of a project (sorted server-side by order, createdAt). */
export function useTodos(projectId: string) {
  return useQuery({
    queryKey: todoKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<ProjectTodo[]>(`/projects/${projectId}/todos`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

export function useCreateTodo(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (title: string) => {
      const { data } = await apiClient.post<ProjectTodo>(`/projects/${projectId}/todos`, {
        title,
      });
      return data;
    },
    onSuccess: (todo) => {
      queryClient.invalidateQueries({ queryKey: todoKeys.list(projectId) });
      toast.success('Todo added', todo.title);
    },
    onError: (err) => toast.error('Couldn’t add todo', getApiErrorMessage(err)),
  });
}

export interface UpdateTodoInput {
  id: string;
  patch: Partial<Pick<ProjectTodo, 'title' | 'done' | 'order'>>;
}

type TodoSnapshot = ProjectTodo[] | undefined;

/**
 * Optimistic update (mirrors useTaskMutations): patch the cached list immediately,
 * roll back on failure, re-sync with the server after settling.
 */
export function useUpdateTodo(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateTodoInput) => {
      const { data } = await apiClient.patch<ProjectTodo>(
        `/projects/${projectId}/todos/${id}`,
        patch,
      );
      return data;
    },
    onMutate: async ({ id, patch }): Promise<{ snapshot: TodoSnapshot }> => {
      await queryClient.cancelQueries({ queryKey: todoKeys.list(projectId) });
      const snapshot = queryClient.getQueryData<ProjectTodo[]>(todoKeys.list(projectId));
      queryClient.setQueryData<ProjectTodo[]>(todoKeys.list(projectId), (prev) =>
        prev?.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      );
      return { snapshot };
    },
    onError: (err, _vars, context) => {
      queryClient.setQueryData(todoKeys.list(projectId), context?.snapshot);
      toast.error('Couldn’t update todo', getApiErrorMessage(err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.list(projectId) });
    },
  });
}

export function useDeleteTodo(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/todos/${id}`);
      return id;
    },
    // Optimistic: drop the row from the cached list before the request resolves.
    onMutate: async (id): Promise<{ snapshot: TodoSnapshot }> => {
      await queryClient.cancelQueries({ queryKey: todoKeys.list(projectId) });
      const snapshot = queryClient.getQueryData<ProjectTodo[]>(todoKeys.list(projectId));
      queryClient.setQueryData<ProjectTodo[]>(todoKeys.list(projectId), (prev) =>
        prev?.filter((t) => t.id !== id),
      );
      return { snapshot };
    },
    onSuccess: () => toast.success('Todo deleted'),
    onError: (err, _id, context) => {
      queryClient.setQueryData(todoKeys.list(projectId), context?.snapshot);
      toast.error('Couldn’t delete todo', getApiErrorMessage(err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: todoKeys.list(projectId) });
    },
  });
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Task } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';
import { taskKeys } from './useTasks';

/**
 * Task write path — now backed by the real API.
 *
 * The DB is the source of truth, but the UX stays optimistic: edits patch the React
 * Query cache immediately (so a Kanban drag feels instant), the request persists in the
 * background, and a failure rolls the cache back. After settling we invalidate so the
 * next read reflects actual DB state.
 */

/** Fields accepted when creating a task; the server derives id/key/timestamps. */
export interface CreateTaskInput {
  title: string;
  projectId: string;
  status: Task['status'];
  priority: Task['priority'];
  assigneeId?: string;
  labels?: string[];
  estimatedHours?: number;
  dueDate?: string;
  description?: string;
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      const { data } = await apiClient.post<Task>('/tasks', input);
      return data;
    },
    onSuccess: (task) => {
      // Prepend the real (server-keyed) task to every cached LIST; guard on array so
      // the prefix match doesn't corrupt detail caches.
      queryClient.setQueriesData<Task[]>({ queryKey: taskKeys.all }, (prev) =>
        Array.isArray(prev) ? [task, ...prev] : prev,
      );
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success('Task created', `${task.key} · ${task.title}`);
    },
    onError: (err) => toast.error('Couldn’t create task', getApiErrorMessage(err)),
  });
}

export interface UpdateTaskInput {
  id: string;
  patch: Partial<Omit<Task, 'id'>>;
}

type TaskQuerySnapshot = [readonly unknown[], unknown][];

export function useUpdateTask() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateTaskInput) => {
      const { data } = await apiClient.patch<Task>(`/tasks/${id}`, toRequestBody(patch));
      return data;
    },
    // Optimistic: patch the cache before the request resolves.
    onMutate: async ({ id, patch }): Promise<{ snapshot: TaskQuerySnapshot }> => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const snapshot = queryClient.getQueriesData({ queryKey: taskKeys.all });

      const apply = (t: Task) => (t.id === id ? { ...t, ...patch } : t);
      queryClient.setQueriesData<Task[]>({ queryKey: taskKeys.all }, (prev) =>
        Array.isArray(prev) ? prev.map(apply) : prev,
      );
      queryClient.setQueryData<Task | null>(taskKeys.detail(id), (prev) =>
        prev ? { ...prev, ...patch } : prev,
      );
      return { snapshot };
    },
    onError: (err, _vars, context) => {
      // Roll back every cache entry we touched, then report.
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error('Couldn’t update task', getApiErrorMessage(err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/tasks/${id}`);
      return id;
    },
    // Optimistic: drop the task from every cached list before the request resolves.
    onMutate: async (id): Promise<{ snapshot: TaskQuerySnapshot }> => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const snapshot = queryClient.getQueriesData({ queryKey: taskKeys.all });
      queryClient.setQueriesData<Task[]>({ queryKey: taskKeys.all }, (prev) =>
        Array.isArray(prev) ? prev.filter((t) => t.id !== id) : prev,
      );
      queryClient.removeQueries({ queryKey: taskKeys.detail(id) });
      return { snapshot };
    },
    onSuccess: () => toast.success('Task deleted'),
    onError: (err, _id, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error('Couldn’t delete task', getApiErrorMessage(err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/**
 * Build the PATCH body. A field the user explicitly cleared arrives as `undefined`
 * (e.g. unassign, remove due date); JSON would drop it, so we send `null` to tell the
 * server to clear it. Absent keys simply aren't in the patch and stay unchanged.
 */
function toRequestBody(patch: Partial<Omit<Task, 'id'>>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    body[key] = value === undefined ? null : value;
  }
  return body;
}

import { useQuery } from '@tanstack/react-query';
import type { Task, TaskStatus } from '@productos/shared';
import { apiClient } from '@/lib/api-client';

export interface TaskFilters {
  projectId?: string;
  /** Joined server-side via task → project → product. */
  productId?: string;
  status?: TaskStatus;
  assigneeId?: string;
}

export const taskKeys = {
  all: ['tasks'] as const,
  list: (filters: TaskFilters) => ['tasks', filters] as const,
  detail: (id: string) => ['tasks', id] as const,
};

/**
 * Tasks, optionally filtered by project, product, status, or assignee. Filters are
 * applied server-side (scoped to the JWT workspace); the DB is now the source of truth,
 * so there is no seed-merge layer — a reload reflects actual persisted state.
 */
export function useTasks(filters: TaskFilters = {}) {
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<Task[]>('/tasks', {
        params: {
          ...(filters.projectId ? { projectId: filters.projectId } : {}),
          ...(filters.productId ? { productId: filters.productId } : {}),
          ...(filters.status ? { status: filters.status } : {}),
          ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
        },
      });
      return data;
    },
  });
}

/** A single task by id. Returns `null` on 404 (preserving the mock contract). */
export function useTask(id: string) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: async () => {
      try {
        const { data } = await apiClient.get<Task>(`/tasks/${id}`);
        return data;
      } catch (err) {
        if (isNotFound(err)) return null;
        throw err;
      }
    },
    enabled: Boolean(id),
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

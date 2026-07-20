import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Document } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const sharedDocumentKeys = {
  all: ['shared-documents'] as const,
  list: () => ['shared-documents', 'list'] as const,
};

/** Organization-wide shared documents (server sorts by updatedAt desc). */
export function useSharedDocuments() {
  return useQuery({
    queryKey: sharedDocumentKeys.list(),
    queryFn: async () => {
      const { data } = await apiClient.get<Document[]>('/shared/documents');
      return data;
    },
  });
}

/** Fields accepted when creating a shared document (server fills excerpt/author). */
export type CreateSharedDocumentInput = {
  title: string;
  content?: string;
  tags?: string[];
};

export type UpdateSharedDocumentInput = {
  id: string;
  patch: Partial<CreateSharedDocumentInput>;
};

export function useCreateSharedDocument() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateSharedDocumentInput) => {
      const { data } = await apiClient.post<Document>('/shared/documents', input);
      return data;
    },
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: sharedDocumentKeys.all });
      toast.success('Document added', doc.title);
    },
    onError: (err) => toast.error('Couldn’t add document', getApiErrorMessage(err)),
  });
}

export function useUpdateSharedDocument() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateSharedDocumentInput) => {
      const { data } = await apiClient.patch<Document>(`/shared/documents/${id}`, patch);
      return data;
    },
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: sharedDocumentKeys.all });
      toast.success('Document updated', doc.title);
    },
    onError: (err) => toast.error('Couldn’t update document', getApiErrorMessage(err)),
  });
}

export function useDeleteSharedDocument() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/shared/documents/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sharedDocumentKeys.all });
      toast.success('Document deleted');
    },
    onError: (err) => toast.error('Couldn’t delete document', getApiErrorMessage(err)),
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MeetingNote } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const meetingKeys = {
  all: ['meetings'] as const,
  list: (projectId: string) => ['meetings', projectId] as const,
};

/** Meeting notes of one project (server sorts by date desc). */
export function useMeetings(projectId: string) {
  return useQuery({
    queryKey: meetingKeys.list(projectId),
    queryFn: async () => {
      const { data } = await apiClient.get<MeetingNote[]>(`/projects/${projectId}/meetings`);
      return data;
    },
    enabled: Boolean(projectId),
  });
}

/** Fields accepted when creating a meeting note (server fills id/timestamps). */
export type CreateMeetingNoteInput = Partial<
  Omit<MeetingNote, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>
> & { title: string; date: string };

export type UpdateMeetingNoteInput = {
  id: string;
  patch: Partial<Omit<MeetingNote, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>>;
};

export function useCreateMeetingNote(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateMeetingNoteInput) => {
      const { data } = await apiClient.post<MeetingNote>(`/projects/${projectId}/meetings`, input);
      return data;
    },
    onSuccess: (note) => {
      queryClient.invalidateQueries({ queryKey: meetingKeys.list(projectId) });
      toast.success('Meeting note added', note.title);
    },
    onError: (err) => toast.error('Couldn’t add meeting note', getApiErrorMessage(err)),
  });
}

export function useUpdateMeetingNote(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateMeetingNoteInput) => {
      const { data } = await apiClient.patch<MeetingNote>(
        `/projects/${projectId}/meetings/${id}`,
        patch,
      );
      return data;
    },
    onSuccess: (note) => {
      queryClient.invalidateQueries({ queryKey: meetingKeys.list(projectId) });
      toast.success('Meeting note updated', note.title);
    },
    onError: (err) => toast.error('Couldn’t update meeting note', getApiErrorMessage(err)),
  });
}

export function useDeleteMeetingNote(projectId: string) {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/projects/${projectId}/meetings/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingKeys.list(projectId) });
      toast.success('Meeting note deleted');
    },
    onError: (err) => toast.error('Couldn’t delete meeting note', getApiErrorMessage(err)),
  });
}

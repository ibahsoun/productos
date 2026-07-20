import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MeetingNote } from '@productos/shared';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';

export const orgMeetingKeys = {
  all: ['org-meetings'] as const,
  list: () => ['org-meetings', 'list'] as const,
};

/** Organization-level general meetings (server sorts by date desc). */
export function useOrgMeetings() {
  return useQuery({
    queryKey: orgMeetingKeys.list(),
    queryFn: async () => {
      const { data } = await apiClient.get<MeetingNote[]>('/organization/meetings');
      return data;
    },
  });
}

/** Fields accepted when creating an org meeting (server fills id/timestamps). */
export type CreateOrgMeetingInput = Partial<
  Omit<MeetingNote, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>
> & { title: string; date: string };

export type UpdateOrgMeetingInput = {
  id: string;
  patch: Partial<Omit<MeetingNote, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>>;
};

export function useCreateOrgMeeting() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (input: CreateOrgMeetingInput) => {
      const { data } = await apiClient.post<MeetingNote>('/organization/meetings', input);
      return data;
    },
    onSuccess: (meeting) => {
      queryClient.invalidateQueries({ queryKey: orgMeetingKeys.all });
      toast.success('Meeting added', meeting.title);
    },
    onError: (err) => toast.error('Couldn’t add meeting', getApiErrorMessage(err)),
  });
}

export function useUpdateOrgMeeting() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async ({ id, patch }: UpdateOrgMeetingInput) => {
      const { data } = await apiClient.patch<MeetingNote>(`/organization/meetings/${id}`, patch);
      return data;
    },
    onSuccess: (meeting) => {
      queryClient.invalidateQueries({ queryKey: orgMeetingKeys.all });
      toast.success('Meeting updated', meeting.title);
    },
    onError: (err) => toast.error('Couldn’t update meeting', getApiErrorMessage(err)),
  });
}

export function useDeleteOrgMeeting() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/organization/meetings/${id}`);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orgMeetingKeys.all });
      toast.success('Meeting deleted');
    },
    onError: (err) => toast.error('Couldn’t delete meeting', getApiErrorMessage(err)),
  });
}

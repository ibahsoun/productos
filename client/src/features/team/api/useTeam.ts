import { useQuery } from '@tanstack/react-query';
import type { TeamMember } from '@productos/shared';
import { mockQuery, teamMembers } from '@/data';

export const teamKeys = {
  all: ['team'] as const,
  detail: (id: string) => ['team', id] as const,
};

export function useTeamMembers() {
  return useQuery({
    queryKey: teamKeys.all,
    queryFn: () => mockQuery<TeamMember[]>(() => teamMembers),
  });
}

export function useTeamMember(id: string) {
  return useQuery({
    queryKey: teamKeys.detail(id),
    queryFn: () => mockQuery<TeamMember | null>(() => teamMembers.find((m) => m.id === id) ?? null),
    enabled: Boolean(id),
  });
}

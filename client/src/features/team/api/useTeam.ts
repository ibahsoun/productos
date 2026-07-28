import { useQuery } from '@tanstack/react-query';
import type { TeamMember } from '@productos/shared';
import { mockQuery, teamMembers } from '@/data';
import { useAuth } from '@/features/auth/AuthProvider';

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

/**
 * The TeamMember that represents the signed-in user — the bridge between the auth
 * principal (User) and the task-assignment directory (TeamMember). Resolved by email
 * against the team directory; if the account isn't in that directory, a member is
 * synthesized from the auth user (id = user.id) so you are ALWAYS assignable to
 * yourself, regardless of the directory. Returns null only while signed out.
 *
 * Centralized here so "me" resolves in one place; when the team directory becomes
 * DB-backed with a server-provided memberId, only this hook changes.
 */
export function useCurrentMember(): TeamMember | null {
  const { user } = useAuth();
  const team = useTeamMembers();
  if (!user) return null;
  const email = user.email.trim().toLowerCase();
  const matched = team.data?.find((m) => m.email.trim().toLowerCase() === email);
  if (matched) return matched;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: 'online',
    joinedAt: new Date(0).toISOString(),
  };
}

/**
 * The assignable directory for the current user: the team plus "me" (when the signed-in
 * account isn't already a directory entry). Feed this to assignee pickers and name
 * resolvers so a task assigned to yourself renders your name everywhere.
 */
export function useAssignableMembers(): TeamMember[] {
  const team = useTeamMembers();
  const me = useCurrentMember();
  const base = team.data ?? [];
  if (me && !base.some((m) => m.id === me.id)) return [me, ...base];
  return base;
}

export function useTeamMember(id: string) {
  return useQuery({
    queryKey: teamKeys.detail(id),
    queryFn: () => mockQuery<TeamMember | null>(() => teamMembers.find((m) => m.id === id) ?? null),
    enabled: Boolean(id),
  });
}

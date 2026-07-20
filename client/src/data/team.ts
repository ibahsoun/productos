import type { TeamMember } from '@productos/shared';
import { isoAgo } from './seed-utils';

/** Hand-authored team. The first member is the signed-in user (Alex Chen). */
export const teamMembers: TeamMember[] = [
  { id: 'tm_1', name: 'Alex Chen', email: 'alex@productos.dev', role: 'Project Lead', status: 'online', joinedAt: isoAgo(420) },
  { id: 'tm_2', name: 'Sarah Kim', email: 'sarah@productos.dev', role: 'Staff Engineer', status: 'online', joinedAt: isoAgo(380) },
  { id: 'tm_3', name: 'Marcus Wright', email: 'marcus@productos.dev', role: 'Backend Engineer', status: 'away', joinedAt: isoAgo(300) },
  { id: 'tm_4', name: 'Elena Garcia', email: 'elena@productos.dev', role: 'Product Designer', status: 'online', joinedAt: isoAgo(260) },
  { id: 'tm_5', name: 'Devon Park', email: 'devon@productos.dev', role: 'Frontend Engineer', status: 'offline', joinedAt: isoAgo(210) },
  { id: 'tm_6', name: 'Priya Nair', email: 'priya@productos.dev', role: 'QA Lead', status: 'online', joinedAt: isoAgo(190) },
  { id: 'tm_7', name: 'Tomás Silva', email: 'tomas@productos.dev', role: 'DevOps Engineer', status: 'away', joinedAt: isoAgo(150) },
  { id: 'tm_8', name: 'Hannah Lee', email: 'hannah@productos.dev', role: 'Data Scientist', status: 'online', joinedAt: isoAgo(120) },
  { id: 'tm_9', name: 'Omar Haddad', email: 'omar@productos.dev', role: 'Engineering Manager', status: 'offline', joinedAt: isoAgo(95) },
  { id: 'tm_10', name: 'Yuki Tanaka', email: 'yuki@productos.dev', role: 'Technical Writer', status: 'online', joinedAt: isoAgo(60) },
];

/** The current user for the shell (sidebar/topbar). */
export const currentUser = teamMembers[0];

export const teamMemberIds = teamMembers.map((m) => m.id);

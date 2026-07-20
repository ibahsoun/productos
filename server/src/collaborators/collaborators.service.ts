import { randomBytes } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Collaborator as PrismaCollaborator } from '@prisma/client';
import type { Collaborator, CollaboratorStatus } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateCollaboratorDto } from './dto/create-collaborator.dto';
import type { UpdateCollaboratorDto } from './dto/update-collaborator.dto';

/** Reduced public shape of an invite (no email, no ids, no token echo). */
export interface PublicInvite {
  projectName: string;
  name: string;
  role: Collaborator['role'];
  compensation: Collaborator['compensation'];
  equityPercent?: number;
  stipendAmount?: number;
  status: CollaboratorStatus;
}

/**
 * Collaborators of a project. Authed methods take the caller's `workspaceId` (from the
 * JWT, never the body) and verify the parent project belongs to that workspace before
 * any operation. Public invite methods resolve scope from the invite token row itself.
 */
@Injectable()
export class CollaboratorsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<Collaborator[]> {
    await this.assertProject(workspaceId, projectId);
    const rows = await this.prisma.collaborator.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toCollaborator);
  }

  async create(
    workspaceId: string,
    projectId: string,
    dto: CreateCollaboratorDto,
  ): Promise<Collaborator> {
    await this.assertProject(workspaceId, projectId);
    const row = await this.prisma.collaborator.create({
      data: {
        id: `collab_${cuidish()}`,
        workspaceId,
        projectId,
        name: dto.name,
        email: dto.email,
        role: dto.role,
        compensation: dto.compensation,
        equityPercent: dto.equityPercent,
        stipendAmount: dto.stipendAmount,
        notes: dto.notes,
        status: 'invited',
        inviteToken: `inv_${randomBytes(12).toString('hex')}`,
      },
    });
    return toCollaborator(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateCollaboratorDto,
  ): Promise<Collaborator> {
    await this.assertProject(workspaceId, projectId);
    await this.assertCollaborator(projectId, id);
    const row = await this.prisma.collaborator.update({
      where: { id },
      data: {
        name: dto.name,
        email: dto.email,
        role: dto.role,
        compensation: dto.compensation,
        equityPercent: dto.equityPercent,
        stipendAmount: dto.stipendAmount,
        notes: dto.notes,
        status: dto.status,
      },
    });
    return toCollaborator(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProject(workspaceId, projectId);
    await this.assertCollaborator(projectId, id);
    await this.prisma.collaborator.delete({ where: { id } });
  }

  // --- Public invite endpoints (scope comes from the token row) -------------

  async getInvite(token: string): Promise<PublicInvite> {
    const row = await this.prisma.collaborator.findUnique({
      where: { inviteToken: token },
      include: { project: { select: { name: true } } },
    });
    if (!row) throw new NotFoundException('Unknown invite token');
    return {
      projectName: row.project.name,
      name: row.name,
      role: row.role,
      compensation: row.compensation,
      equityPercent: row.equityPercent ?? undefined,
      stipendAmount: row.stipendAmount ?? undefined,
      status: row.status,
    };
  }

  /** Idempotent: once the invite left `invited`, a second call just echoes the status. */
  async respondToInvite(token: string, accept: boolean): Promise<{ status: CollaboratorStatus }> {
    const row = await this.prisma.collaborator.findUnique({
      where: { inviteToken: token },
      select: { id: true, status: true },
    });
    if (!row) throw new NotFoundException('Unknown invite token');
    if (row.status !== 'invited') return { status: row.status };

    const updated = await this.prisma.collaborator.update({
      where: { id: row.id },
      data: { status: accept ? 'active' : 'declined' },
      select: { status: true },
    });
    return { status: updated.status };
  }

  // --- helpers --------------------------------------------------------------

  private async assertProject(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertCollaborator(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.collaborator.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Collaborator ${id} not found`);
  }
}

/** Map a Prisma row to the shared `Collaborator` shape (ISO dates, null → undefined). */
function toCollaborator(c: PrismaCollaborator): Collaborator {
  return {
    id: c.id,
    projectId: c.projectId,
    name: c.name,
    email: c.email,
    role: c.role,
    compensation: c.compensation,
    equityPercent: c.equityPercent ?? undefined,
    stipendAmount: c.stipendAmount ?? undefined,
    notes: c.notes ?? undefined,
    status: c.status,
    inviteToken: c.inviteToken,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

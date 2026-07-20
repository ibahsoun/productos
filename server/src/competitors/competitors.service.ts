import { Injectable, NotFoundException } from '@nestjs/common';
import type { Competitor as PrismaCompetitor } from '@prisma/client';
import type { Competitor } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateCompetitorDto } from './dto/create-competitor.dto';
import type { UpdateCompetitorDto } from './dto/update-competitor.dto';

/**
 * Competitor research entries. Every method first verifies the parent project belongs
 * to the caller's workspace (the tenant comes from the JWT, never the client), so one
 * workspace can never read or mutate another's competitors.
 */
@Injectable()
export class CompetitorsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<Competitor[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.competitor.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toCompetitor);
  }

  async create(
    workspaceId: string,
    projectId: string,
    dto: CreateCompetitorDto,
  ): Promise<Competitor> {
    await this.assertProjectExists(workspaceId, projectId);
    const row = await this.prisma.competitor.create({
      data: {
        id: `comp_${cuidish()}`,
        workspaceId,
        projectId,
        name: dto.name,
        website: dto.website,
        pricing: dto.pricing,
        features: dto.features ?? [],
        strengths: dto.strengths,
        weaknesses: dto.weaknesses,
        notes: dto.notes,
      },
    });
    return toCompetitor(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateCompetitorDto,
  ): Promise<Competitor> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertCompetitorExists(projectId, id);
    const row = await this.prisma.competitor.update({
      where: { id },
      data: {
        name: dto.name,
        website: dto.website,
        pricing: dto.pricing,
        features: dto.features,
        strengths: dto.strengths,
        weaknesses: dto.weaknesses,
        notes: dto.notes,
        updatedAt: new Date(),
      },
    });
    return toCompetitor(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertCompetitorExists(projectId, id);
    await this.prisma.competitor.delete({ where: { id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertCompetitorExists(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.competitor.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Competitor ${id} not found`);
  }
}

/**
 * Project a Prisma row to the shared `Competitor` shape (ISO dates, null → undefined,
 * no workspaceId).
 */
function toCompetitor(c: PrismaCompetitor): Competitor {
  return {
    id: c.id,
    projectId: c.projectId,
    name: c.name,
    website: c.website ?? undefined,
    pricing: c.pricing ?? undefined,
    features: c.features,
    strengths: c.strengths ?? undefined,
    weaknesses: c.weaknesses ?? undefined,
    notes: c.notes ?? undefined,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

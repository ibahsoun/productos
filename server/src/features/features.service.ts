import { Injectable, NotFoundException } from '@nestjs/common';
import type { Feature as PrismaFeature } from '@prisma/client';
import type { Feature } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateFeatureDto } from './dto/create-feature.dto';
import type { UpdateFeatureDto } from './dto/update-feature.dto';

/**
 * Product features. Every method first verifies the parent project belongs to the
 * caller's workspace (the tenant comes from the JWT, never the client), so one
 * workspace can never read or mutate another's features.
 */
@Injectable()
export class FeaturesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<Feature[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.feature.findMany({
      where: { projectId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toFeature);
  }

  async create(workspaceId: string, projectId: string, dto: CreateFeatureDto): Promise<Feature> {
    await this.assertProjectExists(workspaceId, projectId);
    const max = await this.prisma.feature.aggregate({
      where: { projectId },
      _max: { order: true },
    });
    const row = await this.prisma.feature.create({
      data: {
        id: `feat_${cuidish()}`,
        workspaceId,
        projectId,
        title: dto.title,
        description: dto.description,
        status: dto.status ?? 'suggested',
        source: dto.source ?? 'manual',
        environment: dto.environment ?? 'none',
        isAi: dto.isAi ?? false,
        aiMonthlyCost: dto.aiMonthlyCost,
        bundle: dto.bundle,
        targetVersion: dto.targetVersion,
        order: (max._max.order ?? -1) + 1,
      },
    });
    return toFeature(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateFeatureDto,
  ): Promise<Feature> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertFeatureExists(projectId, id);
    const row = await this.prisma.feature.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        source: dto.source,
        environment: dto.environment,
        isAi: dto.isAi,
        aiMonthlyCost: dto.aiMonthlyCost,
        bundle: dto.bundle,
        targetVersion: dto.targetVersion,
        order: dto.order,
        updatedAt: new Date(),
      },
    });
    return toFeature(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertFeatureExists(projectId, id);
    await this.prisma.feature.delete({ where: { id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertFeatureExists(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.feature.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Feature ${id} not found`);
  }
}

/**
 * Project a Prisma row to the shared `Feature` shape (ISO dates, null → undefined,
 * no workspaceId).
 */
function toFeature(f: PrismaFeature): Feature {
  return {
    id: f.id,
    projectId: f.projectId,
    title: f.title,
    description: f.description ?? undefined,
    status: f.status,
    source: f.source,
    environment: f.environment,
    isAi: f.isAi,
    aiMonthlyCost: f.aiMonthlyCost ?? undefined,
    bundle: f.bundle ?? undefined,
    targetVersion: f.targetVersion ?? undefined,
    order: f.order,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

import { Injectable, NotFoundException } from '@nestjs/common';
import type { MarketingItem as PrismaMarketingItem } from '@prisma/client';
import type { MarketingItem } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMarketingItemDto } from './dto/create-marketing-item.dto';
import type { UpdateMarketingItemDto } from './dto/update-marketing-item.dto';

/**
 * Marketing items (collaborations + growth offers). Every method first verifies the
 * parent project belongs to the caller's workspace (the tenant comes from the JWT,
 * never the client), so one workspace can never read or mutate another's items.
 */
@Injectable()
export class MarketingService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<MarketingItem[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.marketingItem.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toMarketingItem);
  }

  async create(
    workspaceId: string,
    projectId: string,
    dto: CreateMarketingItemDto,
  ): Promise<MarketingItem> {
    await this.assertProjectExists(workspaceId, projectId);
    const row = await this.prisma.marketingItem.create({
      data: {
        id: `mkt_${cuidish()}`,
        workspaceId,
        projectId,
        title: dto.title,
        kind: dto.kind,
        partner: dto.partner,
        status: dto.status ?? 'idea',
        budget: dto.budget,
        link: dto.link,
        notes: dto.notes,
      },
    });
    return toMarketingItem(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateMarketingItemDto,
  ): Promise<MarketingItem> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertItemExists(projectId, id);
    const row = await this.prisma.marketingItem.update({
      where: { id },
      data: {
        title: dto.title,
        kind: dto.kind,
        partner: dto.partner,
        status: dto.status,
        budget: dto.budget,
        link: dto.link,
        notes: dto.notes,
        updatedAt: new Date(),
      },
    });
    return toMarketingItem(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertItemExists(projectId, id);
    await this.prisma.marketingItem.delete({ where: { id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertItemExists(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.marketingItem.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Marketing item ${id} not found`);
  }
}

/**
 * Project a Prisma row to the shared `MarketingItem` shape (ISO dates,
 * null → undefined, no workspaceId).
 */
function toMarketingItem(m: PrismaMarketingItem): MarketingItem {
  return {
    id: m.id,
    projectId: m.projectId,
    title: m.title,
    kind: m.kind,
    partner: m.partner ?? undefined,
    status: m.status,
    budget: m.budget ?? undefined,
    link: m.link ?? undefined,
    notes: m.notes ?? undefined,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

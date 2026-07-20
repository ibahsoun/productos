import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, RoadmapItem as PrismaRoadmapItem } from '@prisma/client';
import type { RoadmapItem } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateRoadmapItemDto } from './dto/create-roadmap-item.dto';
import type { UpdateRoadmapItemDto } from './dto/update-roadmap-item.dto';

/**
 * All methods take the caller's `workspaceId` (resolved from the JWT in the controller,
 * NEVER from the request body) and scope every query by it, so one workspace can never
 * read or mutate another's roadmap items.
 */
@Injectable()
export class RoadmapsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string): Promise<RoadmapItem[]> {
    const rows = await this.prisma.roadmapItem.findMany({ where: { workspaceId } });
    return sortBySeedOrder(rows).map(toRoadmapItem);
  }

  async findOne(workspaceId: string, id: string): Promise<RoadmapItem> {
    const row = await this.prisma.roadmapItem.findFirst({ where: { id, workspaceId } });
    if (!row) throw new NotFoundException(`Roadmap item ${id} not found`);
    return toRoadmapItem(row);
  }

  async create(workspaceId: string, dto: CreateRoadmapItemDto): Promise<RoadmapItem> {
    const row = await this.prisma.roadmapItem.create({
      data: {
        id: `rm_${cuidish()}`,
        workspaceId,
        title: dto.title,
        description: dto.description ?? null,
        status: dto.status,
        quarter: dto.quarter,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        progress: dto.progress,
      },
    });
    return toRoadmapItem(row);
  }

  async update(workspaceId: string, id: string, dto: UpdateRoadmapItemDto): Promise<RoadmapItem> {
    await this.assertExists(workspaceId, id);

    const data: Prisma.RoadmapItemUpdateInput = {
      title: dto.title,
      description: dto.description,
      status: dto.status,
      quarter: dto.quarter,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      progress: dto.progress,
    };

    const row = await this.prisma.roadmapItem.update({ where: { id }, data });
    return toRoadmapItem(row);
  }

  async remove(workspaceId: string, id: string): Promise<void> {
    await this.assertExists(workspaceId, id);
    await this.prisma.roadmapItem.delete({ where: { id } });
  }

  private async assertExists(workspaceId: string, id: string): Promise<void> {
    const found = await this.prisma.roadmapItem.findFirst({
      where: { id, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Roadmap item ${id} not found`);
  }
}

/**
 * Project a Prisma row to the shared `RoadmapItem` shape: ISO date strings + the same
 * enum strings, `null` description collapsed to `undefined`, and the server-only
 * `workspaceId` dropped.
 */
function toRoadmapItem(r: PrismaRoadmapItem): RoadmapItem {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? undefined,
    status: r.status,
    quarter: r.quarter,
    startDate: r.startDate.toISOString(),
    endDate: r.endDate.toISOString(),
    progress: r.progress,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

/**
 * Order to match the mock's authored sequence (rm_1…rm_n). Seeded numeric ids sort by
 * number; API-created ids (rm_<ts>) sort after, by creation time.
 */
function sortBySeedOrder<T extends { id: string; createdAt: Date }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      seedOrderKey(a.id) - seedOrderKey(b.id) || a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

function seedOrderKey(id: string): number {
  const match = id.match(/_(\d+)$/);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

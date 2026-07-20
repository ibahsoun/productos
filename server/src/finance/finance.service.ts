import { Injectable, NotFoundException } from '@nestjs/common';
import type { FinanceEntry as PrismaFinanceEntry } from '@prisma/client';
import type { FinanceEntry } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateFinanceEntryDto } from './dto/create-finance-entry.dto';
import type { UpdateFinanceEntryDto } from './dto/update-finance-entry.dto';

/**
 * Project finance entries. Every method first verifies the parent project belongs to the
 * caller's workspace (the tenant comes from the JWT, never the client), so one workspace
 * can never read or mutate another's finance data.
 */
@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<FinanceEntry[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.financeEntry.findMany({
      where: { projectId },
      orderBy: [{ month: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toFinanceEntry);
  }

  async create(
    workspaceId: string,
    projectId: string,
    dto: CreateFinanceEntryDto,
  ): Promise<FinanceEntry> {
    await this.assertProjectExists(workspaceId, projectId);
    const row = await this.prisma.financeEntry.create({
      data: {
        id: `fin_${cuidish()}`,
        workspaceId,
        projectId,
        month: dto.month,
        kind: dto.kind,
        amount: dto.amount,
        category: dto.category,
        description: dto.description,
      },
    });
    return toFinanceEntry(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateFinanceEntryDto,
  ): Promise<FinanceEntry> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertEntryExists(projectId, id);
    const row = await this.prisma.financeEntry.update({
      where: { id },
      data: {
        month: dto.month,
        kind: dto.kind,
        amount: dto.amount,
        category: dto.category,
        description: dto.description,
        updatedAt: new Date(),
      },
    });
    return toFinanceEntry(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertEntryExists(projectId, id);
    await this.prisma.financeEntry.delete({ where: { id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertEntryExists(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.financeEntry.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Finance entry ${id} not found`);
  }
}

/** Project a Prisma row to the shared `FinanceEntry` shape (ISO dates, no workspaceId). */
function toFinanceEntry(e: PrismaFinanceEntry): FinanceEntry {
  return {
    id: e.id,
    projectId: e.projectId,
    month: e.month,
    kind: e.kind,
    category: e.category ?? undefined,
    description: e.description ?? undefined,
    amount: e.amount,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

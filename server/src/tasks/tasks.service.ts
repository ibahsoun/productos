import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Task as PrismaTask } from '@prisma/client';
import type { Task } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateTaskDto } from './dto/create-task.dto';
import type { UpdateTaskDto } from './dto/update-task.dto';
import type { TaskQueryDto } from './dto/task-query.dto';

/**
 * All methods take the caller's `workspaceId` (resolved from the JWT in the controller,
 * NEVER from the request body) and scope every query by it, so one workspace can never
 * read or mutate another's tasks.
 */
@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, filters: TaskQueryDto): Promise<Task[]> {
    const where: Prisma.TaskWhereInput = { workspaceId };
    if (filters.projectId) where.projectId = filters.projectId;
    if (filters.status) where.status = filters.status;
    if (filters.assigneeId) where.assigneeId = filters.assigneeId;

    const rows = await this.prisma.task.findMany({ where });
    return sortBySeedOrder(rows).map(toTask);
  }

  async findOne(workspaceId: string, id: string): Promise<Task> {
    const row = await this.prisma.task.findFirst({ where: { id, workspaceId } });
    if (!row) throw new NotFoundException(`Task ${id} not found`);
    return toTask(row);
  }

  async create(workspaceId: string, dto: CreateTaskDto): Promise<Task> {
    // Tenancy: the parent project must belong to the caller's workspace.
    const project = await this.prisma.project.findFirst({
      where: { id: dto.projectId, workspaceId },
      select: { id: true, name: true },
    });
    if (!project) {
      throw new BadRequestException(`Project ${dto.projectId} not found in this workspace`);
    }

    const key = await this.nextKey(workspaceId, project.id, project.name);

    const row = await this.prisma.task.create({
      data: {
        id: `task_${cuidish()}`,
        workspaceId,
        projectId: dto.projectId,
        key,
        title: dto.title,
        status: dto.status,
        priority: dto.priority,
        description: dto.description ?? null,
        assigneeId: dto.assigneeId ?? null,
        reporterId: dto.reporterId ?? null,
        labels: dto.labels ?? [],
        estimatedHours: dto.estimatedHours ?? null,
        loggedHours: dto.loggedHours ?? 0,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
    });
    return toTask(row);
  }

  async update(workspaceId: string, id: string, dto: UpdateTaskDto): Promise<Task> {
    await this.assertExists(workspaceId, id);
    if (dto.projectId) {
      await this.assertProjectInWorkspace(workspaceId, dto.projectId);
    }

    // Pass-through semantics: `undefined` → leave unchanged, `null` → clear.
    const data: Prisma.TaskUpdateInput = {
      title: dto.title,
      status: dto.status,
      priority: dto.priority,
      description: dto.description,
      assigneeId: dto.assigneeId,
      reporterId: dto.reporterId,
      labels: dto.labels,
      estimatedHours: dto.estimatedHours,
      loggedHours: dto.loggedHours,
      dueDate:
        dto.dueDate === undefined ? undefined : dto.dueDate === null ? null : new Date(dto.dueDate),
    };
    if (dto.projectId) {
      data.project = { connect: { id: dto.projectId } };
    }

    const row = await this.prisma.task.update({ where: { id }, data });
    return toTask(row);
  }

  async remove(workspaceId: string, id: string): Promise<void> {
    await this.assertExists(workspaceId, id);
    await this.prisma.task.delete({ where: { id } });
  }

  private async assertExists(workspaceId: string, id: string): Promise<void> {
    const found = await this.prisma.task.findFirst({
      where: { id, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Task ${id} not found`);
  }

  private async assertProjectInWorkspace(workspaceId: string, projectId: string): Promise<void> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!project) {
      throw new BadRequestException(`Project ${projectId} not found in this workspace`);
    }
  }

  /**
   * Next task key for a project, e.g. "AR-102" — a short prefix derived from the project
   * name plus one past the highest existing `<PREFIX>-<n>` among that project's tasks.
   */
  private async nextKey(workspaceId: string, projectId: string, projectName: string): Promise<string> {
    const prefix = keyPrefix(projectName);
    const tasks = await this.prisma.task.findMany({
      where: { workspaceId, projectId },
      select: { key: true },
    });
    const re = new RegExp(`^${escapeRegExp(prefix)}-(\\d+)$`);
    let max = 100;
    for (const t of tasks) {
      const m = t.key.match(re);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return `${prefix}-${max + 1}`;
  }
}

/** Short uppercase key prefix from a project name, e.g. "Apollo Revamp" → "AR". */
function keyPrefix(name: string): string {
  const initials = name
    .replace(/[^A-Za-z ]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (initials || 'TSK').slice(0, 3);
}

/**
 * Project a Prisma row to the shared `Task` shape: ISO date strings, same enum strings,
 * `null` optionals collapsed to `undefined` (so JSON omits them, matching the mock), and
 * the server-only `workspaceId` dropped.
 */
function toTask(t: PrismaTask): Task {
  return {
    id: t.id,
    key: t.key,
    projectId: t.projectId,
    title: t.title,
    description: t.description ?? undefined,
    status: t.status,
    priority: t.priority,
    assigneeId: t.assigneeId ?? undefined,
    reporterId: t.reporterId ?? undefined,
    labels: t.labels,
    estimatedHours: t.estimatedHours ?? undefined,
    loggedHours: t.loggedHours ?? undefined,
    dueDate: t.dueDate ? t.dueDate.toISOString() : undefined,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

/**
 * Order to match the mock's authored sequence (task_1…task_n) so the board/list render
 * identically. Seeded numeric ids sort by number; API-created ids (task_<ts>) sort
 * after, by creation time.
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

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

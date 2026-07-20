import { Injectable, NotFoundException } from '@nestjs/common';
import type { ProjectTodo as PrismaProjectTodo } from '@prisma/client';
import type { ProjectTodo } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateTodoDto } from './dto/create-todo.dto';
import type { UpdateTodoDto } from './dto/update-todo.dto';

/**
 * Project todos. Every method first verifies the parent project belongs to the caller's
 * workspace (the tenant comes from the JWT, never the client), so one workspace can
 * never read or mutate another's todos.
 */
@Injectable()
export class TodosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<ProjectTodo[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.projectTodo.findMany({
      where: { projectId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toProjectTodo);
  }

  async create(workspaceId: string, projectId: string, dto: CreateTodoDto): Promise<ProjectTodo> {
    await this.assertProjectExists(workspaceId, projectId);
    const max = await this.prisma.projectTodo.aggregate({
      where: { projectId },
      _max: { order: true },
    });
    const row = await this.prisma.projectTodo.create({
      data: {
        id: `ptodo_${cuidish()}`,
        workspaceId,
        projectId,
        title: dto.title,
        order: (max._max.order ?? -1) + 1,
      },
    });
    return toProjectTodo(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateTodoDto,
  ): Promise<ProjectTodo> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertTodoExists(projectId, id);
    const row = await this.prisma.projectTodo.update({
      where: { id },
      data: {
        title: dto.title,
        done: dto.done,
        order: dto.order,
        updatedAt: new Date(),
      },
    });
    return toProjectTodo(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertTodoExists(projectId, id);
    await this.prisma.projectTodo.delete({ where: { id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertTodoExists(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.projectTodo.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Todo ${id} not found`);
  }
}

/** Project a Prisma row to the shared `ProjectTodo` shape (ISO dates, no workspaceId). */
function toProjectTodo(t: PrismaProjectTodo): ProjectTodo {
  return {
    id: t.id,
    projectId: t.projectId,
    title: t.title,
    done: t.done,
    order: t.order,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

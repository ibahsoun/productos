import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Project as PrismaProject } from '@prisma/client';
import type { Project } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';
import type { ImportProjectDto } from './dto/import-project.dto';
import { parseProjectMarkdown, renderProjectMarkdown } from './project-markdown';

/**
 * All methods take the caller's `workspaceId` (resolved from the JWT in the controller,
 * NEVER from the request body) and scope every query by it, so one workspace can never
 * read or mutate another's projects.
 */
@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string): Promise<Project[]> {
    const rows = await this.prisma.project.findMany({ where: { workspaceId } });
    return sortBySeedOrder(rows).map(toProject);
  }

  async findOne(workspaceId: string, id: string): Promise<Project> {
    const row = await this.prisma.project.findFirst({ where: { id, workspaceId } });
    if (!row) throw new NotFoundException(`Project ${id} not found`);
    return toProject(row);
  }

  async create(workspaceId: string, dto: CreateProjectDto): Promise<Project> {
    const row = await this.prisma.project.create({
      data: {
        id: `proj_${cuidish()}`,
        workspaceId,
        name: dto.name,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        progress: dto.progress,
        stage: dto.stage ?? 'concept',
        releaseVersion: dto.releaseVersion ?? 0,
        brief: dto.brief,
        leadId: dto.leadId,
        memberIds: dto.memberIds ?? [],
        startDate: new Date(dto.startDate),
        dueDate: new Date(dto.dueDate),
      },
    });
    return toProject(row);
  }

  async update(workspaceId: string, id: string, dto: UpdateProjectDto): Promise<Project> {
    await this.assertExists(workspaceId, id);

    const data: Prisma.ProjectUpdateInput = {
      name: dto.name,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      progress: dto.progress,
      stage: dto.stage,
      releaseVersion: dto.releaseVersion,
      brief: dto.brief,
      leadId: dto.leadId,
      memberIds: dto.memberIds,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
    };

    const row = await this.prisma.project.update({ where: { id }, data });
    return toProject(row);
  }

  async remove(workspaceId: string, id: string): Promise<void> {
    await this.assertExists(workspaceId, id);
    // Tasks/bugs/documents referencing this project cascade or null per the schema.
    await this.prisma.project.delete({ where: { id } });
  }

  /**
   * Render the project (plus todos, features, environments, design-thinking notes,
   * beta waves and collaborators) as a self-contained project.md the user can hand
   * to a coding assistant (Claude Code / Codex) or re-import later.
   */
  async exportMarkdown(
    workspaceId: string,
    id: string,
  ): Promise<{ filename: string; markdown: string }> {
    const project = await this.prisma.project.findFirst({ where: { id, workspaceId } });
    if (!project) throw new NotFoundException(`Project ${id} not found`);

    const [todos, features, environments, collaborators, waves, designNotes] = await Promise.all([
      this.prisma.projectTodo.findMany({ where: { projectId: id }, orderBy: { order: 'asc' } }),
      this.prisma.feature.findMany({ where: { projectId: id }, orderBy: { order: 'asc' } }),
      this.prisma.projectEnvironment.findMany({ where: { projectId: id } }),
      this.prisma.collaborator.findMany({ where: { projectId: id } }),
      this.prisma.betaWave.findMany({ where: { projectId: id }, orderBy: { order: 'asc' } }),
      this.prisma.designThinkingNote.findMany({ where: { projectId: id } }),
    ]);

    const markdown = renderProjectMarkdown({
      project,
      todos,
      features,
      environments,
      collaborators,
      waves,
      designNotes,
    });
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return { filename: `${slug || 'project'}.md`, markdown };
  }

  /**
   * Create a project from an uploaded project.md / design.md: the title, description,
   * "## Features" bullets and "## Todos" checkboxes are parsed into real rows, and the
   * whole markdown is preserved as the project brief.
   */
  async importFromMarkdown(workspaceId: string, dto: ImportProjectDto): Promise<Project> {
    const parsed = parseProjectMarkdown(dto.markdown);
    const now = new Date();
    const due = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const row = await this.prisma.project.create({
      data: {
        id: `proj_${cuidish()}`,
        workspaceId,
        name: dto.name?.trim() || parsed.name,
        description: parsed.description || 'Imported from markdown brief.',
        status: 'planning',
        priority: 'medium',
        progress: 0,
        stage: 'concept',
        releaseVersion: 0,
        brief: dto.markdown,
        leadId: '',
        memberIds: [],
        startDate: now,
        dueDate: due,
      },
    });

    if (parsed.features.length) {
      await this.prisma.feature.createMany({
        data: parsed.features.map((f, i) => ({
          id: `feat_${cuidish()}${i}`,
          workspaceId,
          projectId: row.id,
          title: f.title,
          description: f.description,
          status: 'suggested' as const,
          source: 'manual' as const,
          order: i,
        })),
      });
    }
    if (parsed.todos.length) {
      await this.prisma.projectTodo.createMany({
        data: parsed.todos.map((t, i) => ({
          id: `ptodo_${cuidish()}${i}`,
          workspaceId,
          projectId: row.id,
          title: t.title,
          done: t.done,
          order: i,
        })),
      });
    }

    return toProject(row);
  }

  private async assertExists(workspaceId: string, id: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${id} not found`);
  }
}

/**
 * Project a Prisma row to the shared `Project` shape: ISO date strings + the same enum
 * strings, and drop the server-only `workspaceId`.
 */
function toProject(p: PrismaProject): Project {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    status: p.status,
    priority: p.priority,
    progress: p.progress,
    stage: p.stage,
    releaseVersion: p.releaseVersion,
    brief: p.brief ?? undefined,
    leadId: p.leadId,
    memberIds: p.memberIds,
    startDate: p.startDate.toISOString(),
    dueDate: p.dueDate.toISOString(),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

/**
 * Order to match the mock's authored sequence (proj_1…proj_n) so the cards render
 * identically. Seeded numeric ids sort by number; API-created ids (proj_<ts>) sort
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

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

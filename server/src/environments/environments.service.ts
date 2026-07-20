import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EnvironmentKind } from '@prisma/client';
import type { ProjectEnvironment as PrismaProjectEnvironment } from '@prisma/client';
import type { ProjectEnvironment } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { UpsertEnvironmentDto } from './dto/upsert-environment.dto';

/** Canonical display order for environment kinds. */
const KIND_ORDER: readonly EnvironmentKind[] = [
  EnvironmentKind.testing,
  EnvironmentKind.dev,
  EnvironmentKind.uat,
  EnvironmentKind.prod,
];

/**
 * Project environments (testing/dev/uat/prod links). One row per (project, kind),
 * upserted via PUT. Every method first verifies the parent project belongs to the
 * caller's workspace — the tenant comes from the JWT, never the client.
 */
@Injectable()
export class EnvironmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<ProjectEnvironment[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.projectEnvironment.findMany({ where: { projectId } });
    return rows
      .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
      .map(toProjectEnvironment);
  }

  async upsert(
    workspaceId: string,
    projectId: string,
    kind: string,
    dto: UpsertEnvironmentDto,
  ): Promise<ProjectEnvironment> {
    const parsedKind = parseKind(kind);
    await this.assertProjectExists(workspaceId, projectId);
    const row = await this.prisma.projectEnvironment.upsert({
      where: { projectId_kind: { projectId, kind: parsedKind } },
      create: {
        id: `penv_${cuidish()}`,
        workspaceId,
        projectId,
        kind: parsedKind,
        url: dto.url,
        username: dto.username,
        password: dto.password,
        notes: dto.notes,
      },
      update: {
        url: dto.url,
        // PUT semantics: replace — omitted optionals clear the stored value.
        username: dto.username ?? null,
        password: dto.password ?? null,
        notes: dto.notes ?? null,
        updatedAt: new Date(),
      },
    });
    return toProjectEnvironment(row);
  }

  async remove(workspaceId: string, projectId: string, kind: string): Promise<void> {
    const parsedKind = parseKind(kind);
    await this.assertProjectExists(workspaceId, projectId);
    const found = await this.prisma.projectEnvironment.findUnique({
      where: { projectId_kind: { projectId, kind: parsedKind } },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`No ${parsedKind} environment for project ${projectId}`);
    await this.prisma.projectEnvironment.delete({ where: { id: found.id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }
}

/** Validate the `:kind` path param against the Prisma enum; 400 on garbage. */
function parseKind(kind: string): EnvironmentKind {
  if ((Object.values(EnvironmentKind) as string[]).includes(kind)) {
    return kind as EnvironmentKind;
  }
  throw new BadRequestException(
    `Invalid environment kind '${kind}' — expected one of: ${Object.values(EnvironmentKind).join(', ')}`,
  );
}

/**
 * Project a Prisma row to the shared `ProjectEnvironment` shape (ISO dates,
 * null → undefined, no workspaceId).
 */
function toProjectEnvironment(e: PrismaProjectEnvironment): ProjectEnvironment {
  return {
    id: e.id,
    projectId: e.projectId,
    kind: e.kind,
    url: e.url,
    username: e.username ?? undefined,
    password: e.password ?? undefined,
    notes: e.notes ?? undefined,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

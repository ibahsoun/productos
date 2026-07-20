import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DesignThinkingStep } from '@prisma/client';
import type { DesignThinkingNote as PrismaDesignThinkingNote } from '@prisma/client';
import type { DesignThinkingNote } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { UpdateDesignThinkingNoteDto } from './dto/update-design-thinking-note.dto';

/** Canonical order of the five design-thinking steps. */
const STEP_ORDER: readonly DesignThinkingStep[] = [
  DesignThinkingStep.empathize,
  DesignThinkingStep.define,
  DesignThinkingStep.ideate,
  DesignThinkingStep.prototype,
  DesignThinkingStep.test,
];

/**
 * Design-thinking notes: one note per step per project, upserted lazily. Every method
 * first verifies the parent project belongs to the caller's workspace — the tenant
 * comes from the JWT, never the client.
 */
@Injectable()
export class DesignThinkingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Always returns all five steps in canonical order (empathize, define, ideate,
   * prototype, test), synthesizing empty defaults for steps without a saved row.
   */
  async findAll(workspaceId: string, projectId: string): Promise<DesignThinkingNote[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.designThinkingNote.findMany({ where: { projectId } });
    const byStep = new Map(rows.map((row) => [row.step, row]));
    return STEP_ORDER.map((step) => {
      const row = byStep.get(step);
      return row ? toDesignThinkingNote(row) : emptyNote(projectId, step);
    });
  }

  async upsert(
    workspaceId: string,
    projectId: string,
    step: string,
    dto: UpdateDesignThinkingNoteDto,
  ): Promise<DesignThinkingNote> {
    const parsedStep = parseStep(step);
    await this.assertProjectExists(workspaceId, projectId);
    const row = await this.prisma.designThinkingNote.upsert({
      where: { projectId_step: { projectId, step: parsedStep } },
      create: {
        id: `dtn_${cuidish()}`,
        workspaceId,
        projectId,
        step: parsedStep,
        notes: dto.notes ?? '',
        completed: dto.completed ?? false,
      },
      update: {
        notes: dto.notes,
        completed: dto.completed,
        updatedAt: new Date(),
      },
    });
    return toDesignThinkingNote(row);
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }
}

/** Validate the `:step` path param against the Prisma enum; 400 on garbage. */
function parseStep(step: string): DesignThinkingStep {
  if ((Object.values(DesignThinkingStep) as string[]).includes(step)) {
    return step as DesignThinkingStep;
  }
  throw new BadRequestException(
    `Invalid design-thinking step '${step}' — expected one of: ${Object.values(DesignThinkingStep).join(', ')}`,
  );
}

/** Synthesized default for a step the project hasn't saved yet. */
function emptyNote(projectId: string, step: DesignThinkingStep): DesignThinkingNote {
  return {
    id: `dt_${step}_${projectId}`,
    projectId,
    step,
    notes: '',
    completed: false,
    updatedAt: new Date(0).toISOString(),
  };
}

/**
 * Project a Prisma row to the shared `DesignThinkingNote` shape (ISO dates,
 * no workspaceId).
 */
function toDesignThinkingNote(n: PrismaDesignThinkingNote): DesignThinkingNote {
  return {
    id: n.id,
    projectId: n.projectId,
    step: n.step,
    notes: n.notes,
    completed: n.completed,
    updatedAt: n.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

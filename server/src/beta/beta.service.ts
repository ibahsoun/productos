import { randomBytes } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { BetaWave as PrismaWave, FeedbackEntry as PrismaFeedbackEntry } from '@prisma/client';
import type { BetaWave, DeploymentPhase, FeedbackEntry, WaveStatus } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateWaveDto } from './dto/create-wave.dto';
import type { UpdateWaveDto } from './dto/update-wave.dto';
import type { SubmitFeedbackDto } from './dto/submit-feedback.dto';

/** Reduced public shape of a wave for the tester-facing feedback page. */
export interface PublicFeedbackWave {
  projectName: string;
  waveName: string;
  phase: DeploymentPhase;
  status: WaveStatus;
  features: Array<{ id: string; title: string; description?: string }>;
}

/**
 * Beta waves + tester feedback. Authed methods take the caller's `workspaceId` (from
 * the JWT, never the body) and verify the parent project belongs to that workspace
 * before any operation. Public feedback methods resolve scope from the wave's token.
 */
@Injectable()
export class BetaService {
  constructor(private readonly prisma: PrismaService) {}

  // --- Waves (authed) -------------------------------------------------------

  async findWaves(workspaceId: string, projectId: string): Promise<BetaWave[]> {
    await this.assertProject(workspaceId, projectId);
    const rows = await this.prisma.betaWave.findMany({
      where: { projectId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(toWave);
  }

  async createWave(workspaceId: string, projectId: string, dto: CreateWaveDto): Promise<BetaWave> {
    await this.assertProject(workspaceId, projectId);
    const [featureIds, max] = await Promise.all([
      this.filterFeatureIds(projectId, dto.featureIds),
      this.prisma.betaWave.aggregate({ where: { projectId }, _max: { order: true } }),
    ]);
    const row = await this.prisma.betaWave.create({
      data: {
        id: `wave_${cuidish()}`,
        workspaceId,
        projectId,
        name: dto.name,
        phase: dto.phase,
        notes: dto.notes,
        featureIds,
        feedbackToken: `fb_${randomBytes(12).toString('hex')}`,
        order: (max._max.order ?? -1) + 1,
      },
    });
    return toWave(row);
  }

  async updateWave(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateWaveDto,
  ): Promise<BetaWave> {
    await this.assertProject(workspaceId, projectId);
    await this.assertWave(projectId, id);
    const row = await this.prisma.betaWave.update({
      where: { id },
      data: {
        name: dto.name,
        phase: dto.phase,
        status: dto.status,
        notes: dto.notes,
        // Unknown/foreign feature ids are silently dropped, never stored.
        featureIds: dto.featureIds ? await this.filterFeatureIds(projectId, dto.featureIds) : undefined,
      },
    });
    return toWave(row);
  }

  async removeWave(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProject(workspaceId, projectId);
    await this.assertWave(projectId, id);
    await this.prisma.betaWave.delete({ where: { id } });
  }

  // --- Feedback listing (authed) --------------------------------------------

  async findFeedback(
    workspaceId: string,
    projectId: string,
    waveId?: string,
  ): Promise<FeedbackEntry[]> {
    await this.assertProject(workspaceId, projectId);
    const rows = await this.prisma.feedbackEntry.findMany({
      // Scoped through the wave relation so entries of other projects can never leak.
      where: { wave: { projectId }, ...(waveId ? { waveId } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toFeedbackEntry);
  }

  // --- Public feedback endpoints (scope comes from the token row) -----------

  async getPublicWave(token: string): Promise<PublicFeedbackWave> {
    const wave = await this.prisma.betaWave.findUnique({
      where: { feedbackToken: token },
      include: { project: { select: { name: true } } },
    });
    if (!wave) throw new NotFoundException('Unknown feedback token');

    // Resolve featureIds → features, preserving wave order and skipping deleted ids.
    const features = await this.prisma.feature.findMany({
      where: { id: { in: wave.featureIds }, projectId: wave.projectId },
      select: { id: true, title: true, description: true },
    });
    const byId = new Map(features.map((f) => [f.id, f]));
    return {
      projectName: wave.project.name,
      waveName: wave.name,
      phase: wave.phase,
      status: wave.status,
      features: wave.featureIds
        .map((id) => byId.get(id))
        .filter((f): f is NonNullable<typeof f> => Boolean(f))
        .map((f) => ({ id: f.id, title: f.title, description: f.description ?? undefined })),
    };
  }

  async submitFeedback(token: string, dto: SubmitFeedbackDto): Promise<{ submitted: number }> {
    const wave = await this.prisma.betaWave.findUnique({
      where: { feedbackToken: token },
      select: { id: true, workspaceId: true, featureIds: true },
    });
    if (!wave) throw new NotFoundException('Unknown feedback token');

    const allowed = new Set(wave.featureIds);
    const unknown = dto.entries.filter((e) => !allowed.has(e.featureId));
    if (unknown.length) {
      throw new BadRequestException(
        `Feedback references features not in this wave: ${[...new Set(unknown.map((e) => e.featureId))].join(', ')}`,
      );
    }

    const testerName = dto.testerName?.trim() || undefined;
    await this.prisma.feedbackEntry.createMany({
      data: dto.entries.map((e, i) => ({
        id: `fbe_${cuidish()}${i}`,
        workspaceId: wave.workspaceId,
        waveId: wave.id,
        featureId: e.featureId,
        testerName,
        rating: e.rating,
        comment: e.comment,
      })),
    });
    return { submitted: dto.entries.length };
  }

  // --- helpers --------------------------------------------------------------

  /** Keep only ids that reference existing features of THIS project (silent filter). */
  private async filterFeatureIds(projectId: string, featureIds?: string[]): Promise<string[]> {
    if (!featureIds?.length) return [];
    const unique = [...new Set(featureIds)];
    const existing = await this.prisma.feature.findMany({
      where: { id: { in: unique }, projectId },
      select: { id: true },
    });
    const known = new Set(existing.map((f) => f.id));
    return unique.filter((id) => known.has(id));
  }

  private async assertProject(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertWave(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.betaWave.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Wave ${id} not found`);
  }
}

/** Map a Prisma row to the shared `BetaWave` shape (ISO dates, null → undefined). */
function toWave(w: PrismaWave): BetaWave {
  return {
    id: w.id,
    projectId: w.projectId,
    name: w.name,
    phase: w.phase,
    status: w.status,
    featureIds: w.featureIds,
    notes: w.notes ?? undefined,
    feedbackToken: w.feedbackToken,
    order: w.order,
    createdAt: w.createdAt.toISOString(),
    updatedAt: w.updatedAt.toISOString(),
  };
}

/** Map a Prisma row to the shared `FeedbackEntry` shape. */
function toFeedbackEntry(e: PrismaFeedbackEntry): FeedbackEntry {
  return {
    id: e.id,
    waveId: e.waveId,
    featureId: e.featureId,
    testerName: e.testerName ?? undefined,
    rating: e.rating ?? undefined,
    comment: e.comment,
    createdAt: e.createdAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

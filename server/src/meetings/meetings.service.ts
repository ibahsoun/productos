import { Injectable, NotFoundException } from '@nestjs/common';
import type { MeetingNote as PrismaMeetingNote } from '@prisma/client';
import type { MeetingNote } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMeetingDto } from './dto/create-meeting.dto';
import type { UpdateMeetingDto } from './dto/update-meeting.dto';

/**
 * Meeting notes. Every method first verifies the parent project belongs to the
 * caller's workspace (the tenant comes from the JWT, never the client), so one
 * workspace can never read or mutate another's meetings.
 */
@Injectable()
export class MeetingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string, projectId: string): Promise<MeetingNote[]> {
    await this.assertProjectExists(workspaceId, projectId);
    const rows = await this.prisma.meetingNote.findMany({
      where: { projectId },
      orderBy: { date: 'desc' },
    });
    return rows.map(toMeetingNote);
  }

  async create(
    workspaceId: string,
    projectId: string,
    dto: CreateMeetingDto,
  ): Promise<MeetingNote> {
    await this.assertProjectExists(workspaceId, projectId);
    const row = await this.prisma.meetingNote.create({
      data: {
        id: `meet_${cuidish()}`,
        workspaceId,
        projectId,
        title: dto.title,
        audience: dto.audience ?? 'other',
        topic: dto.topic ?? 'other',
        attendees: dto.attendees ?? [],
        date: new Date(dto.date),
        content: dto.content ?? '',
      },
    });
    return toMeetingNote(row);
  }

  async update(
    workspaceId: string,
    projectId: string,
    id: string,
    dto: UpdateMeetingDto,
  ): Promise<MeetingNote> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertMeetingExists(projectId, id);
    const row = await this.prisma.meetingNote.update({
      where: { id },
      data: {
        title: dto.title,
        audience: dto.audience,
        topic: dto.topic,
        attendees: dto.attendees,
        date: dto.date !== undefined ? new Date(dto.date) : undefined,
        content: dto.content,
        updatedAt: new Date(),
      },
    });
    return toMeetingNote(row);
  }

  async remove(workspaceId: string, projectId: string, id: string): Promise<void> {
    await this.assertProjectExists(workspaceId, projectId);
    await this.assertMeetingExists(projectId, id);
    await this.prisma.meetingNote.delete({ where: { id } });
  }

  private async assertProjectExists(workspaceId: string, projectId: string): Promise<void> {
    const found = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Project ${projectId} not found`);
  }

  private async assertMeetingExists(projectId: string, id: string): Promise<void> {
    const found = await this.prisma.meetingNote.findFirst({
      where: { id, projectId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Meeting ${id} not found`);
  }
}

/** Project a Prisma row to the shared `MeetingNote` shape (ISO dates, no workspaceId). */
function toMeetingNote(m: PrismaMeetingNote): MeetingNote {
  return {
    id: m.id,
    projectId: m.projectId ?? undefined,
    title: m.title,
    audience: m.audience,
    topic: m.topic,
    attendees: m.attendees,
    date: m.date.toISOString(),
    content: m.content,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

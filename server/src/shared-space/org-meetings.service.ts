import { Injectable, NotFoundException } from '@nestjs/common';
import type { MeetingNote as PrismaMeetingNote } from '@prisma/client';
import type { MeetingNote } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateMeetingDto } from '../meetings/dto/create-meeting.dto';
import type { UpdateMeetingDto } from '../meetings/dto/update-meeting.dto';

/**
 * Organization-level (workspace-wide) meeting notes: MeetingNote rows with
 * `projectId = null`. Every query is scoped by { workspaceId, projectId: null },
 * so these endpoints can never read or mutate a project's meetings — and the
 * tenant comes from the JWT, never the client.
 */
@Injectable()
export class OrgMeetingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string): Promise<MeetingNote[]> {
    const rows = await this.prisma.meetingNote.findMany({
      where: { workspaceId, projectId: null },
      orderBy: { date: 'desc' },
    });
    return rows.map(toMeetingNote);
  }

  async create(workspaceId: string, dto: CreateMeetingDto): Promise<MeetingNote> {
    const row = await this.prisma.meetingNote.create({
      data: {
        id: `meet_${cuidish()}`,
        workspaceId,
        projectId: null,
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

  async update(workspaceId: string, id: string, dto: UpdateMeetingDto): Promise<MeetingNote> {
    await this.assertMeetingExists(workspaceId, id);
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

  async remove(workspaceId: string, id: string): Promise<void> {
    await this.assertMeetingExists(workspaceId, id);
    await this.prisma.meetingNote.delete({ where: { id } });
  }

  /** 404 unless the meeting exists, belongs to the workspace AND is org-level (projectId null). */
  private async assertMeetingExists(workspaceId: string, id: string): Promise<void> {
    const found = await this.prisma.meetingNote.findFirst({
      where: { id, workspaceId, projectId: null },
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

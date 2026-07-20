import { Injectable, NotFoundException } from '@nestjs/common';
import type { Document as PrismaDocument } from '@prisma/client';
import type { Document } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateDocumentDto } from './dto/create-document.dto';
import type { UpdateDocumentDto } from './dto/update-document.dto';

/**
 * Shared (workspace-wide) documents: Document rows with `projectId = null`.
 * Every query is scoped by { workspaceId, projectId: null } — the tenant comes
 * from the JWT, never the client. The server owns `excerpt` (derived from
 * content) and `authorId` (the caller).
 */
@Injectable()
export class SharedDocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(workspaceId: string): Promise<Document[]> {
    const rows = await this.prisma.document.findMany({
      where: { workspaceId, projectId: null },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(toDocument);
  }

  async create(workspaceId: string, userId: string, dto: CreateDocumentDto): Promise<Document> {
    const row = await this.prisma.document.create({
      data: {
        id: `doc_${cuidish()}`,
        workspaceId,
        projectId: null,
        title: dto.title,
        excerpt: computeExcerpt(dto.content),
        content: dto.content ?? null,
        authorId: userId,
        tags: dto.tags ?? [],
      },
    });
    return toDocument(row);
  }

  async update(workspaceId: string, id: string, dto: UpdateDocumentDto): Promise<Document> {
    await this.assertDocumentExists(workspaceId, id);
    const row = await this.prisma.document.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        // Excerpt is derived from content, so recompute it whenever content changes.
        excerpt: dto.content !== undefined ? computeExcerpt(dto.content) : undefined,
        tags: dto.tags,
        updatedAt: new Date(),
      },
    });
    return toDocument(row);
  }

  async remove(workspaceId: string, id: string): Promise<void> {
    await this.assertDocumentExists(workspaceId, id);
    await this.prisma.document.delete({ where: { id } });
  }

  /** 404 unless the document exists, belongs to the workspace AND is shared (projectId null). */
  private async assertDocumentExists(workspaceId: string, id: string): Promise<void> {
    const found = await this.prisma.document.findFirst({
      where: { id, workspaceId, projectId: null },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Document ${id} not found`);
  }
}

/**
 * First non-empty, non-heading line of the markdown content, stripped of inline
 * markdown syntax (#, *, _, backticks, link brackets and their () targets),
 * truncated to 160 chars. Empty string when there is no content.
 */
function computeExcerpt(content: string | null | undefined): string {
  if (!content) return '';
  const line = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0 && !l.startsWith('#'));
  if (!line) return '';
  return line
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1') // links/images: keep text, drop the (target)
    .replace(/[#*_`[\]]/g, '')
    .trim()
    .slice(0, 160);
}

/** Project a Prisma row to the shared `Document` shape (ISO dates, null→undefined, no workspaceId). */
function toDocument(d: PrismaDocument): Document {
  return {
    id: d.id,
    title: d.title,
    excerpt: d.excerpt,
    content: d.content ?? undefined,
    authorId: d.authorId,
    projectId: d.projectId ?? undefined,
    tags: d.tags,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

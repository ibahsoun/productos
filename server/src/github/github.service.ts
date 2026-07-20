import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { Priority, TaskStatus, type GithubIntegration } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from '../tasks/tasks.service';
import { fetchFile, fetchRepo, GithubApiError } from './github-api';
import { decryptToken, encryptToken } from './token-crypto';
import type { LinkGithubDto } from './dto/link-github.dto';
import type {
  GithubIntegrationViewDto,
  GithubStatusDto,
  GithubSyncResultDto,
} from './dto/github-view.dto';

const DEFAULT_MODEL = 'claude-opus-4-8';
const MAX_TOKENS = 8192;
const DEFAULT_FILE_PATH = 'business-requirements.md';
const REQUIREMENTS_EXCERPT_LIMIT = 24_000;
const MAX_TASKS_PER_SYNC = 30;
/** Label stamped on every generated task so synced work is identifiable and dedupable. */
const SYNC_LABEL = 'github';

interface ExtractedTask {
  title: string;
  description?: string;
  priority: Priority;
  estimatedHours?: number;
  labels: string[];
}

/**
 * Links a project to a GitHub repo and turns its requirements markdown file into
 * tasks. Sync runs on demand (POST .../sync) and via a background poll that fires
 * when the file's blob SHA changes. All queries are scoped by the caller's
 * workspaceId (from the JWT) — same tenancy rule as every other module.
 */
@Injectable()
export class GithubService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GithubService.name);
  private readonly anthropic: Anthropic | null;
  private readonly model: string;
  private readonly tokenSecret: string;
  private readonly pollIntervalMs: number;
  private pollTimer: NodeJS.Timeout | null = null;
  private polling = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tasks: TasksService,
    config: ConfigService,
  ) {
    const apiKey = config.get<string>('ANTHROPIC_API_KEY');
    this.model = config.get<string>('ANTHROPIC_MODEL') ?? DEFAULT_MODEL;
    this.anthropic = apiKey ? new Anthropic({ apiKey }) : null;
    if (!this.anthropic) {
      this.logger.warn('ANTHROPIC_API_KEY is not set — GitHub task generation will return 503.');
    }
    this.tokenSecret =
      config.get<string>('GITHUB_TOKEN_SECRET') ?? config.get<string>('JWT_ACCESS_SECRET') ?? '';
    const minutes = Number(config.get<string>('GITHUB_SYNC_INTERVAL_MINUTES') ?? '10');
    this.pollIntervalMs = Number.isFinite(minutes) && minutes > 0 ? minutes * 60_000 : 0;
  }

  onModuleInit(): void {
    if (this.pollIntervalMs > 0) {
      this.pollTimer = setInterval(() => void this.pollAll(), this.pollIntervalMs);
      this.pollTimer.unref?.();
      this.logger.log(`GitHub auto-sync polling every ${this.pollIntervalMs / 60_000} min.`);
    }
  }

  onModuleDestroy(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);
  }

  // --- link / status / unlink ----------------------------------------------

  async link(
    workspaceId: string,
    projectId: string,
    dto: LinkGithubDto,
  ): Promise<GithubIntegrationViewDto> {
    await this.assertProjectInWorkspace(workspaceId, projectId);

    const token = dto.token?.trim() || undefined;
    const filePath = dto.filePath?.trim() || DEFAULT_FILE_PATH;
    const branch = dto.branch?.trim() || null;

    // Validate up front so a bad owner/repo/branch/path fails the link, not a later sync.
    try {
      await fetchRepo(dto.repoOwner, dto.repoName, token);
      await fetchFile(dto.repoOwner, dto.repoName, filePath, branch, token);
    } catch (err) {
      throw toLinkError(err, dto, filePath, branch);
    }

    if (token && !this.tokenSecret) {
      throw new ServiceUnavailableException(
        'Cannot store a GitHub token — set GITHUB_TOKEN_SECRET (or JWT_ACCESS_SECRET) in server/.env',
      );
    }

    const data = {
      workspaceId,
      repoOwner: dto.repoOwner,
      repoName: dto.repoName,
      branch,
      filePath,
      tokenCipher: token ? encryptToken(token, this.tokenSecret) : null,
      // Reset sync state so the next sync (manual or polled) regenerates from scratch.
      lastFileSha: null,
      lastSyncedAt: null,
      lastSyncNote: null,
      lastSyncError: null,
    };
    const row = await this.prisma.githubIntegration.upsert({
      where: { projectId },
      create: { id: `ghi_${cuidish()}`, projectId, ...data },
      update: data,
    });
    return toView(row);
  }

  async status(workspaceId: string, projectId: string): Promise<GithubStatusDto> {
    await this.assertProjectInWorkspace(workspaceId, projectId);
    const row = await this.prisma.githubIntegration.findFirst({
      where: { projectId, workspaceId },
    });
    return { linked: Boolean(row), integration: row ? toView(row) : null };
  }

  async unlink(workspaceId: string, projectId: string): Promise<void> {
    const row = await this.prisma.githubIntegration.findFirst({
      where: { projectId, workspaceId },
      select: { id: true },
    });
    if (!row) throw new NotFoundException(`Project ${projectId} has no GitHub integration`);
    await this.prisma.githubIntegration.delete({ where: { id: row.id } });
  }

  // --- sync -----------------------------------------------------------------

  async sync(workspaceId: string, projectId: string, force = false): Promise<GithubSyncResultDto> {
    const integration = await this.prisma.githubIntegration.findFirst({
      where: { projectId, workspaceId },
    });
    if (!integration) {
      throw new NotFoundException(`Project ${projectId} has no GitHub integration`);
    }
    return this.syncIntegration(integration, force);
  }

  private async syncIntegration(
    integration: GithubIntegration,
    force: boolean,
  ): Promise<GithubSyncResultDto> {
    const token = integration.tokenCipher
      ? (decryptToken(integration.tokenCipher, this.tokenSecret) ?? undefined)
      : undefined;

    let file;
    try {
      file = await fetchFile(
        integration.repoOwner,
        integration.repoName,
        integration.filePath,
        integration.branch,
        token,
      );
    } catch (err) {
      const message = toFetchErrorMessage(err, integration);
      await this.recordError(integration.id, message);
      throw new BadGatewayException(message);
    }

    if (!force && file.sha === integration.lastFileSha) {
      return {
        status: 'up_to_date',
        createdCount: 0,
        createdTitles: [],
        note: `${integration.filePath} has not changed since the last sync.`,
      };
    }

    const project = await this.prisma.project.findUnique({
      where: { id: integration.projectId },
      select: { name: true, description: true },
    });
    if (!project) throw new NotFoundException('Project no longer exists');

    const existing = await this.prisma.task.findMany({
      where: { projectId: integration.projectId },
      select: { title: true },
    });
    const existingTitles = existing.map((t) => t.title);

    const extracted = await this.extractTasks(file.text, project, existingTitles);

    // Belt-and-braces dedupe: the model is told to skip existing titles, but filter
    // exact (case-insensitive) matches anyway so a re-run never duplicates work.
    const known = new Set(existingTitles.map((t) => t.trim().toLowerCase()));
    const fresh = extracted.filter((t) => !known.has(t.title.trim().toLowerCase()));

    const createdTitles: string[] = [];
    for (const task of fresh.slice(0, MAX_TASKS_PER_SYNC)) {
      const created = await this.tasks.create(integration.workspaceId, {
        projectId: integration.projectId,
        title: task.title,
        status: TaskStatus.todo,
        priority: task.priority,
        description: task.description ?? null,
        labels: task.labels,
        estimatedHours: task.estimatedHours ?? null,
      });
      createdTitles.push(created.title);
    }

    const note =
      createdTitles.length > 0
        ? `Created ${createdTitles.length} task${createdTitles.length === 1 ? '' : 's'} from ${integration.filePath}.`
        : `No new tasks — everything in ${integration.filePath} is already tracked.`;

    await this.prisma.githubIntegration.update({
      where: { id: integration.id },
      data: {
        lastFileSha: file.sha,
        lastSyncedAt: new Date(),
        lastSyncNote: note,
        lastSyncError: null,
      },
    });

    return { status: 'synced', createdCount: createdTitles.length, createdTitles, note };
  }

  /** Background poll: sync every integration whose file changed; errors are recorded, never thrown. */
  private async pollAll(): Promise<void> {
    if (this.polling || !this.anthropic) return;
    this.polling = true;
    try {
      const integrations = await this.prisma.githubIntegration.findMany();
      for (const integration of integrations) {
        try {
          const result = await this.syncIntegration(integration, false);
          if (result.status === 'synced') {
            this.logger.log(
              `Auto-synced ${integration.repoOwner}/${integration.repoName}: ${result.note}`,
            );
          }
        } catch (err) {
          // recordError already ran for fetch failures; log and move on either way.
          this.logger.warn(
            `Auto-sync failed for ${integration.repoOwner}/${integration.repoName}: ${
              err instanceof Error ? err.message : err
            }`,
          );
        }
      }
    } finally {
      this.polling = false;
    }
  }

  // --- AI extraction --------------------------------------------------------

  private async extractTasks(
    markdown: string,
    project: { name: string; description: string },
    existingTitles: string[],
  ): Promise<ExtractedTask[]> {
    if (!this.anthropic) {
      throw new ServiceUnavailableException(
        'AI is not configured — set ANTHROPIC_API_KEY in server/.env',
      );
    }

    const excerpt =
      markdown.length > REQUIREMENTS_EXCERPT_LIMIT
        ? `${markdown.slice(0, REQUIREMENTS_EXCERPT_LIMIT)}\n…(truncated)`
        : markdown;

    const system =
      'You are a technical project planner. You receive a business/product requirements ' +
      'markdown document and convert it into concrete, actionable development tasks. ' +
      'Reply ONLY with a JSON array of objects shaped ' +
      '{"title": string, "description": string, "priority": "low"|"medium"|"high"|"urgent", ' +
      '"estimatedHours": number, "labels": string[]} — no prose, no markdown fences, nothing ' +
      'outside the array. Rules: titles under 120 chars, imperative mood ("Implement X"); ' +
      'descriptions 1-3 sentences capturing acceptance criteria from the document; ' +
      'estimatedHours is a rough integer estimate; labels are 1-3 short lowercase topic tags; ' +
      `at most ${MAX_TASKS_PER_SYNC} tasks, one per distinct requirement — do not pad. ` +
      'Skip any requirement already covered by the existing task titles provided.';

    const prompt =
      `Project: ${project.name}\nProject description: ${project.description}\n\n` +
      (existingTitles.length
        ? `Existing task titles (do NOT duplicate these):\n${existingTitles.map((t) => `- ${t}`).join('\n')}\n\n`
        : '') +
      `Requirements document:\n\n${excerpt}\n\n` +
      'Extract the tasks now, as a JSON array only. Reply [] if nothing new is needed.';

    return this.completeJsonWithRetry(system, prompt, (raw) => {
      const parsed = extractJsonArray(raw);
      if (!parsed) return null;
      const items = parsed
        .filter((t): t is Record<string, unknown> => typeof t === 'object' && t !== null)
        .filter((t) => typeof t.title === 'string' && t.title.trim().length > 0)
        .map((t) => ({
          title: String(t.title).trim().slice(0, 200),
          description:
            typeof t.description === 'string' && t.description.trim()
              ? t.description.trim().slice(0, 4000)
              : undefined,
          priority: toPriority(t.priority),
          estimatedHours:
            typeof t.estimatedHours === 'number' && t.estimatedHours >= 0
              ? Math.min(Math.round(t.estimatedHours), 100_000)
              : undefined,
          labels: [
            SYNC_LABEL,
            ...(Array.isArray(t.labels)
              ? t.labels
                  .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
                  .map((l) => l.trim().toLowerCase())
                  .slice(0, 3)
              : []),
          ],
        }));
      // An explicitly empty array is a valid "nothing new" answer.
      return items;
    });
  }

  /** One non-streaming completion; returns the concatenated text blocks. */
  private async complete(system: string, prompt: string): Promise<string> {
    if (!this.anthropic) {
      throw new ServiceUnavailableException(
        'AI is not configured — set ANTHROPIC_API_KEY in server/.env',
      );
    }
    try {
      const response = await this.anthropic.messages.create({
        model: this.model,
        max_tokens: MAX_TOKENS,
        system,
        messages: [{ role: 'user', content: prompt }],
      });
      return response.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map((block) => block.text)
        .join('');
    } catch (err) {
      throw toAiGatewayError(err);
    }
  }

  /** Run the completion, parse; on parse failure retry ONCE, then 502. */
  private async completeJsonWithRetry<T>(
    system: string,
    prompt: string,
    parse: (raw: string) => T | null,
  ): Promise<T> {
    const first = parse(await this.complete(system, prompt));
    if (first !== null) return first;

    this.logger.warn('AI reply was not parseable JSON — retrying once.');
    const second = parse(await this.complete(system, prompt));
    if (second !== null) return second;

    throw new BadGatewayException(
      'The AI returned an unexpected response format — please try again.',
    );
  }

  // --- helpers --------------------------------------------------------------

  private async recordError(integrationId: string, message: string): Promise<void> {
    await this.prisma.githubIntegration
      .update({ where: { id: integrationId }, data: { lastSyncError: message } })
      .catch(() => undefined);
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
}

// --- module-private helpers -------------------------------------------------

function toView(row: GithubIntegration): GithubIntegrationViewDto {
  return {
    projectId: row.projectId,
    repoOwner: row.repoOwner,
    repoName: row.repoName,
    branch: row.branch,
    filePath: row.filePath,
    hasToken: Boolean(row.tokenCipher),
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
    lastSyncNote: row.lastSyncNote,
    lastSyncError: row.lastSyncError,
  };
}

function toPriority(value: unknown): Priority {
  return typeof value === 'string' && value in Priority
    ? Priority[value as keyof typeof Priority]
    : Priority.medium;
}

function toLinkError(
  err: unknown,
  dto: { repoOwner: string; repoName: string },
  filePath: string,
  branch: string | null,
): BadRequestException | BadGatewayException {
  const repo = `${dto.repoOwner}/${dto.repoName}`;
  if (err instanceof GithubApiError) {
    if (err.status === 404) {
      return new BadRequestException(
        `Could not find ${filePath} in ${repo}${branch ? ` on branch ${branch}` : ''} — ` +
          'check the repo, branch and file path (private repos need a token).',
      );
    }
    if (err.status === 401 || err.status === 403) {
      return new BadRequestException(
        `GitHub rejected access to ${repo} — the token is invalid or lacks repo read access.`,
      );
    }
  }
  return new BadGatewayException(`Could not reach GitHub to verify ${repo} — try again shortly.`);
}

function toFetchErrorMessage(err: unknown, integration: GithubIntegration): string {
  const repo = `${integration.repoOwner}/${integration.repoName}`;
  if (err instanceof GithubApiError) {
    if (err.status === 404) return `${integration.filePath} was not found in ${repo} anymore.`;
    if (err.status === 401 || err.status === 403) {
      return `GitHub rejected access to ${repo} — the stored token may have expired.`;
    }
  }
  return `Could not fetch ${integration.filePath} from ${repo}.`;
}

/** Friendly 502 for an Anthropic SDK error, never leaking internals. */
function toAiGatewayError(err: unknown): BadGatewayException {
  if (err instanceof Anthropic.AuthenticationError) {
    return new BadGatewayException(
      'The configured Anthropic API key was rejected — check ANTHROPIC_API_KEY.',
    );
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new BadGatewayException('The AI service is rate-limited right now — try again shortly.');
  }
  if (err instanceof Anthropic.APIError) {
    if (err.message.toLowerCase().includes('credit balance')) {
      return new BadGatewayException(
        'The Anthropic account is out of credits — add credits in the Anthropic Console (Plans & Billing) to re-enable AI.',
      );
    }
    return new BadGatewayException('The AI service returned an error — please try again.');
  }
  return new BadGatewayException('The AI request could not be completed.');
}

/** Strip ```json fences and pull the first '['..last ']' slice; null when unparseable. */
function extractJsonArray(raw: string): unknown[] | null {
  const stripped = raw.replace(/```(?:json)?/gi, '').trim();
  const start = stripped.indexOf('[');
  const end = stripped.lastIndexOf(']');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const value = JSON.parse(stripped.slice(start, end + 1)) as unknown;
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

/** Small collision-resistant id suffix (no external dep). */
function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

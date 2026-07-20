import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../prisma/prisma.service';
import type { FeatureChatMessageDto } from './dto/feature-chat.dto';

const DEFAULT_MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 2048;
const BRIEF_EXCERPT_LIMIT = 4000;

export interface FeatureSuggestion {
  title: string;
  description?: string;
}

/**
 * Project-scoped AI helpers (non-streaming). The Anthropic key lives only here,
 * server-side; every endpoint builds its context from Prisma rows scoped to the
 * caller's workspace. Nothing is persisted — the client decides what to keep.
 */
@Injectable()
export class ProjectAiService {
  private readonly logger = new Logger(ProjectAiService.name);
  private readonly anthropic: Anthropic | null;
  private readonly model: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    const apiKey = config.get<string>('ANTHROPIC_API_KEY');
    this.model = config.get<string>('ANTHROPIC_MODEL') ?? DEFAULT_MODEL;
    this.anthropic = apiKey ? new Anthropic({ apiKey }) : null;
    if (!this.anthropic) {
      this.logger.warn('ANTHROPIC_API_KEY is not set — project AI endpoints will return 503.');
    }
  }

  /** Ask for 5–8 new features (JSON array), parsed defensively with one retry. */
  async suggestFeatures(
    workspaceId: string,
    projectId: string,
  ): Promise<{ suggestions: FeatureSuggestion[] }> {
    const context = await this.buildProjectContext(workspaceId, projectId);
    const system =
      'You are a product strategist for a software team. Given the project context, ' +
      'propose 5-8 NEW features that do not duplicate the existing ones. Reply ONLY with a ' +
      'JSON array of objects shaped {"title": string, "description": string} — no prose, ' +
      'no markdown fences, nothing outside the array. Titles under 80 chars; descriptions ' +
      'one or two sentences.';
    const prompt = `${context}\n\nPropose the new features now, as a JSON array only.`;

    const suggestions = await this.completeJsonWithRetry(system, prompt, (raw) => {
      const parsed = extractJsonArray(raw);
      if (!parsed) return null;
      const items = parsed
        .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
        .filter((s) => typeof s.title === 'string' && s.title.trim().length > 0)
        .map((s) => ({
          title: String(s.title).trim(),
          description: typeof s.description === 'string' ? s.description.trim() : undefined,
        }));
      return items.length ? items : null;
    });
    return { suggestions };
  }

  /** Bundle/pricing + code-splitting analysis, returned as plain markdown. */
  async bundleSplit(workspaceId: string, projectId: string): Promise<{ markdown: string }> {
    const context = await this.buildProjectContext(workspaceId, projectId);
    const system =
      'You are a product packaging and web-performance consultant. Reply in clean ' +
      'GitHub-flavored Markdown (headings, lists, tables where useful).';
    const prompt =
      `${context}\n\n` +
      'Suggest how to split this app\'s features into bundles, covering BOTH:\n' +
      '1. Pricing/deployment bundles (e.g. Free / Pro / Enterprise) — which features belong in ' +
      'which tier, factoring each feature\'s AI flag and monthly AI cost as unit economics ' +
      '(AI-powered features carry a running model cost, so place and price them accordingly).\n' +
      '2. Code-splitting / lazy-loading suggestions for the app bundles — which feature areas ' +
      'to load eagerly vs lazily.\n' +
      'Reply with plain markdown only.';

    const markdown = await this.complete(system, prompt);
    return { markdown: markdown.trim() };
  }

  /**
   * Growth & pricing tactics tailored to the project's progress (features + AI costs,
   * existing marketing efforts, users joined so far), returned as plain markdown.
   */
  async growthTips(
    workspaceId: string,
    projectId: string,
    dto: { usersJoined?: number; notes?: string },
  ): Promise<{ markdown: string }> {
    const context = await this.buildGrowthContext(workspaceId, projectId, dto);
    const system =
      'You are a startup growth and pricing consultant. Reply in clean GitHub-flavored ' +
      'Markdown (headings, lists, tables where useful). Be concrete and specific to THIS ' +
      'project — no generic advice.';
    const prompt =
      `${context}\n\n` +
      'Suggest concrete growth & pricing tactics tailored to this project\'s current progress, covering:\n' +
      '1. Referral rewards — e.g. a free month per successful referral; pick reward sizes that ' +
      'make sense given the features\' AI running costs and bundles.\n' +
      '2. Early-bird deals — e.g. the first 50 users get the top bundle at the lowest price; ' +
      'anchor the numbers to the user count so far.\n' +
      '3. Collaboration suggestions — influencers, organizations, content, or events worth ' +
      'pursuing, avoiding duplicates of the marketing efforts already listed.\n' +
      'Factor in the unit economics of AI-powered features when proposing any discount or free tier. ' +
      'Reply with plain markdown only.';

    const markdown = await this.complete(system, prompt);
    return { markdown: markdown.trim() };
  }

  /**
   * Product-copilot chat: converse in `reply` AND extract concrete feature ideas from the
   * LAST user message into `features`. Forces a JSON object reply; nothing is persisted.
   */
  async featureChat(
    workspaceId: string,
    projectId: string,
    messages: FeatureChatMessageDto[],
  ): Promise<{ reply: string; features: FeatureSuggestion[] }> {
    const context = await this.buildProjectContext(workspaceId, projectId);
    const system =
      'You are a product copilot embedded in ProductOS, chatting with a founder about their ' +
      'project. Project context:\n\n' +
      `${context}\n\n` +
      'For every turn reply ONLY with a JSON object shaped ' +
      '{"reply": string, "features": [{"title": string, "description": string}]}. ' +
      '"reply" is your normal conversational answer (plain text, concise and practical). ' +
      '"features" contains any concrete, actionable feature ideas found in the LAST user ' +
      'message, rephrased as short titles + one-sentence descriptions — use an empty array ' +
      'when the last user message contains none. No prose or markdown outside the JSON object.';

    const chat = messages.map((m) => ({ role: m.role, content: m.content }));
    const result = await this.completeJsonWithRetry(system, chat, (raw) => {
      const parsed = extractJsonObject(raw);
      if (!parsed || typeof parsed.reply !== 'string') return null;
      const features = Array.isArray(parsed.features)
        ? parsed.features
            .filter((f): f is Record<string, unknown> => typeof f === 'object' && f !== null)
            .filter((f) => typeof f.title === 'string' && f.title.trim().length > 0)
            .map((f) => ({
              title: String(f.title).trim(),
              description: typeof f.description === 'string' ? f.description.trim() : undefined,
            }))
        : [];
      return { reply: parsed.reply, features };
    });
    return result;
  }

  // --- model plumbing -------------------------------------------------------

  /** One non-streaming completion; returns the concatenated text blocks. */
  private async complete(
    system: string,
    prompt: string | Array<{ role: 'user' | 'assistant'; content: string }>,
  ): Promise<string> {
    if (!this.anthropic) {
      throw new ServiceUnavailableException(
        'AI is not configured — set ANTHROPIC_API_KEY in server/.env',
      );
    }
    const messages = typeof prompt === 'string' ? [{ role: 'user' as const, content: prompt }] : prompt;
    try {
      const response = await this.anthropic.messages.create({
        model: this.model,
        max_tokens: MAX_TOKENS,
        system,
        messages,
      });
      return response.content
        .filter((block): block is Anthropic.TextBlock => block.type === 'text')
        .map((block) => block.text)
        .join('');
    } catch (err) {
      throw toGatewayError(err);
    }
  }

  /** Run the completion, parse; on parse failure retry ONCE, then 502. */
  private async completeJsonWithRetry<T>(
    system: string,
    prompt: string | Array<{ role: 'user' | 'assistant'; content: string }>,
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

  // --- context --------------------------------------------------------------

  /** Project + features + brief excerpt (≤ 4000 chars), 404 if not in the workspace. */
  private async buildProjectContext(workspaceId: string, projectId: string): Promise<string> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
    });
    if (!project) throw new NotFoundException(`Project ${projectId} not found`);

    const features = await this.prisma.feature.findMany({
      where: { projectId },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
      select: { title: true, status: true, isAi: true, aiMonthlyCost: true, bundle: true },
    });

    const lines = [
      `Project: ${project.name}`,
      `Description: ${project.description}`,
      `Stage: ${project.stage}`,
      '',
      features.length ? 'Existing features:' : 'Existing features: (none yet)',
      ...features.map((f) => {
        const flags = [
          `status: ${f.status}`,
          f.isAi ? `AI-powered${f.aiMonthlyCost != null ? `, ~$${f.aiMonthlyCost}/mo` : ''}` : null,
          f.bundle ? `bundle: ${f.bundle}` : null,
        ]
          .filter(Boolean)
          .join('; ');
        return `- ${f.title} (${flags})`;
      }),
    ];

    const brief = project.brief?.trim();
    if (brief) {
      const excerpt = brief.length > BRIEF_EXCERPT_LIMIT ? `${brief.slice(0, BRIEF_EXCERPT_LIMIT)}…` : brief;
      lines.push('', 'Project brief (excerpt):', excerpt);
    }

    return lines.join('\n');
  }

  /**
   * Growth-tips context: project (incl. stage + release version), features with bundles
   * and AI costs, existing marketing items, and the caller-supplied progress numbers.
   * 404 if the project is not in the workspace.
   */
  private async buildGrowthContext(
    workspaceId: string,
    projectId: string,
    dto: { usersJoined?: number; notes?: string },
  ): Promise<string> {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, workspaceId },
    });
    if (!project) throw new NotFoundException(`Project ${projectId} not found`);

    const [features, marketing] = await Promise.all([
      this.prisma.feature.findMany({
        where: { projectId },
        orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
        select: { title: true, status: true, isAi: true, aiMonthlyCost: true, bundle: true },
      }),
      this.prisma.marketingItem.findMany({
        where: { projectId },
        orderBy: { createdAt: 'asc' },
        select: { title: true, kind: true, status: true },
      }),
    ]);

    const lines = [
      `Project: ${project.name}`,
      `Description: ${project.description}`,
      `Stage: ${project.stage}`,
      `Release version: ${project.releaseVersion}`,
      '',
      features.length ? 'Features:' : 'Features: (none yet)',
      ...features.map((f) => {
        const flags = [
          `status: ${f.status}`,
          f.isAi ? `AI-powered${f.aiMonthlyCost != null ? `, ~$${f.aiMonthlyCost}/mo` : ''}` : null,
          f.bundle ? `bundle: ${f.bundle}` : null,
        ]
          .filter(Boolean)
          .join('; ');
        return `- ${f.title} (${flags})`;
      }),
      '',
      marketing.length ? 'Existing marketing efforts:' : 'Existing marketing efforts: (none yet)',
      ...marketing.map((m) => `- ${m.title} (kind: ${m.kind}; status: ${m.status})`),
      '',
      `Users joined so far: ${dto.usersJoined ?? 'unknown'}`,
    ];

    const notes = dto.notes?.trim();
    if (notes) lines.push('', 'Additional notes from the founder:', notes);

    return lines.join('\n');
  }
}

/** Friendly 502 for an Anthropic SDK error, never leaking internals. */
function toGatewayError(err: unknown): BadGatewayException {
  if (err instanceof Anthropic.AuthenticationError) {
    return new BadGatewayException(
      'The configured Anthropic API key was rejected — check ANTHROPIC_API_KEY.',
    );
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new BadGatewayException('The AI service is rate-limited right now — try again shortly.');
  }
  if (err instanceof Anthropic.APIError) {
    // Billing exhaustion arrives as a 400 invalid_request_error — surface it clearly.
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
  const value = parseJsonSlice(raw, '[', ']');
  return Array.isArray(value) ? value : null;
}

/** Strip ```json fences and pull the first '{'..last '}' slice; null when unparseable. */
function extractJsonObject(raw: string): Record<string, unknown> | null {
  const value = parseJsonSlice(raw, '{', '}');
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseJsonSlice(raw: string, open: string, close: string): unknown {
  const stripped = raw.replace(/```(?:json)?/gi, '').trim();
  const start = stripped.indexOf(open);
  const end = stripped.lastIndexOf(close);
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(stripped.slice(start, end + 1));
  } catch {
    return null;
  }
}

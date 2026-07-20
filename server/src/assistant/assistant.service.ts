import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import Anthropic from '@anthropic-ai/sdk';
import type { AiConversation as PrismaConversation, AiMessage as PrismaMessage } from '@prisma/client';
import type { AiConversation, AiMessage } from '@productos/shared';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/decorators/current-user.decorator';

const DEFAULT_MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 2048;

const BASE_SYSTEM =
  'You are ProductOS Assistant, an AI embedded in ProductOS — a product & project ' +
  'management tool for software teams. Be concise and practical. Format every reply in ' +
  'clean GitHub-flavored Markdown (headings, lists, tables, and fenced code blocks where ' +
  'useful). Keep answers focused and skimmable.';

/**
 * Assistant API. Conversations are scoped to (workspaceId, userId) from the JWT — never
 * the client body. The chat endpoint streams a real Anthropic Messages response over SSE
 * and persists both the user message and the completed assistant message via Prisma.
 */
@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly anthropic: Anthropic | null;
  private readonly model: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    const apiKey = config.get<string>('ANTHROPIC_API_KEY');
    this.model = config.get<string>('ANTHROPIC_MODEL') ?? DEFAULT_MODEL;
    // The key lives only here, server-side — it is never serialized to the client.
    this.anthropic = apiKey ? new Anthropic({ apiKey }) : null;
    if (!this.anthropic) {
      this.logger.warn('ANTHROPIC_API_KEY is not set — /assistant/chat will return a configuration notice.');
    }
  }

  // --- History (workspace + user scoped) ----------------------------------

  async listConversations(workspaceId: string, userId: string): Promise<AiConversation[]> {
    const rows = await this.prisma.aiConversation.findMany({
      where: { workspaceId, userId },
      orderBy: { lastMessageAt: 'desc' },
    });
    return rows.map(toConversation);
  }

  async listMessages(workspaceId: string, userId: string, conversationId: string): Promise<AiMessage[]> {
    await this.assertConversation(workspaceId, userId, conversationId);
    const rows = await this.prisma.aiMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toMessage);
  }

  async createConversation(workspaceId: string, userId: string, title?: string): Promise<AiConversation> {
    const now = new Date();
    const row = await this.prisma.aiConversation.create({
      data: {
        id: `conv_${cuidish()}`,
        workspaceId,
        userId,
        title: title?.trim() || 'New conversation',
        lastMessageAt: now,
        messageCount: 0,
      },
    });
    return toConversation(row);
  }

  // --- Streaming chat -----------------------------------------------------

  /**
   * Append the user message, stream the model reply to the client as SSE, and persist the
   * completed assistant message. Owns the response object (controller passes `@Res()`), so
   * it sets headers and always ends the stream — errors become a graceful in-band notice,
   * never a crash.
   */
  async streamChat(
    user: AuthUser,
    conversationId: string | undefined,
    content: string,
    res: Response,
    context?: string,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sse = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`);

    try {
      const conversation = await this.resolveConversation(user, conversationId, content);

      await this.prisma.aiMessage.create({
        data: { id: `msg_${cuidish()}`, conversationId: conversation.id, role: 'user', content },
      });

      // Full prior history (incl. the message we just stored) → model context.
      const history = await this.prisma.aiMessage.findMany({
        where: { conversationId: conversation.id },
        orderBy: { createdAt: 'asc' },
      });
      const messages = history.map((m) => ({ role: m.role, content: m.content }));

      sse({ type: 'meta', conversationId: conversation.id });

      const assembled = await this.runModel(messages, content, sse, res, context);

      await this.prisma.aiMessage.create({
        data: { id: `msg_${cuidish()}`, conversationId: conversation.id, role: 'assistant', content: assembled },
      });
      const messageCount = await this.prisma.aiMessage.count({ where: { conversationId: conversation.id } });
      await this.prisma.aiConversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date(), messageCount },
      });

      sse({ type: 'done', conversationId: conversation.id, content: assembled });
    } catch (err) {
      // Anything unexpected (e.g. DB) — surface a clear in-band notice rather than crashing.
      this.logger.error('streamChat failed', err as Error);
      if (!res.writableEnded) sse({ type: 'error', message: 'The assistant hit an unexpected error.' });
    } finally {
      if (!res.writableEnded) res.end();
    }
  }

  /**
   * Stream tokens from Anthropic into the SSE channel; returns the full assembled text.
   * Missing key or a mid-flight API error is converted to a clear, persisted assistant
   * message instead of throwing.
   */
  private async runModel(
    messages: Array<{ role: 'user' | 'assistant'; content: string }>,
    content: string,
    sse: (data: unknown) => void,
    res: Response,
    context?: string,
  ): Promise<string> {
    if (!this.anthropic) {
      const notice =
        '⚠️ The AI assistant isn’t configured yet. Add `ANTHROPIC_API_KEY` to `server/.env` and restart the API.';
      streamPlainText(notice, sse);
      return notice;
    }

    let assembled = '';
    try {
      const stream = this.anthropic.messages.stream({
        model: this.model,
        max_tokens: MAX_TOKENS,
        system:
          tailoredSystem(content) +
          (context
            ? ` The user is currently viewing: ${context}. When relevant, ground your answer in that context.`
            : ''),
        messages,
      });
      // If the client disconnects, stop generating (and stop billing).
      res.on('close', () => stream.abort());

      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          assembled += event.delta.text;
          sse({ type: 'delta', text: event.delta.text });
        }
      }
    } catch (err) {
      const notice = anthropicErrorMessage(err);
      this.logger.warn(`Anthropic stream error: ${notice}`);
      if (!assembled) {
        assembled = notice;
        sse({ type: 'delta', text: notice });
      } else {
        const tail = `\n\n_(reply interrupted: ${notice})_`;
        assembled += tail;
        sse({ type: 'delta', text: tail });
      }
    }
    return assembled;
  }

  // --- helpers ------------------------------------------------------------

  private async resolveConversation(
    user: AuthUser,
    conversationId: string | undefined,
    content: string,
  ): Promise<PrismaConversation> {
    if (conversationId) {
      const existing = await this.prisma.aiConversation.findFirst({
        where: { id: conversationId, workspaceId: user.workspaceId, userId: user.id },
      });
      if (existing) return existing;
    }
    // New (or unknown/foreign id) → start a fresh conversation owned by the caller.
    return this.prisma.aiConversation.create({
      data: {
        id: `conv_${cuidish()}`,
        workspaceId: user.workspaceId,
        userId: user.id,
        title: titleFrom(content),
        lastMessageAt: new Date(),
        messageCount: 0,
      },
    });
  }

  private async assertConversation(workspaceId: string, userId: string, conversationId: string): Promise<void> {
    const found = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, workspaceId, userId },
      select: { id: true },
    });
    if (!found) throw new NotFoundException(`Conversation ${conversationId} not found`);
  }
}

/** Per suggestion-chip intent, append a tailored instruction to the base system prompt. */
function tailoredSystem(content: string): string {
  const c = content.toLowerCase();
  let addendum = '';
  if (/\b(sql|api|schema)\b/.test(c)) {
    addendum =
      'The user wants a data/API design. Return a SQL schema in a ```sql block and a concise REST API surface in a ```http block; note that resources are workspace-scoped.';
  } else if (c.includes('user stor') || c.includes('stories')) {
    addendum =
      'Return user stories as "As a <role>, I want <goal> so that <benefit>", then a short numbered list of acceptance criteria.';
  } else if (c.includes('document') || c.includes('docs')) {
    addendum =
      'Write technical documentation: short sections, a fenced code example where useful, and a brief Notes list.';
  } else if (c.includes('delay')) {
    addendum =
      'Analyze delivery delays: a numbered list of the top drivers, then a short "Recommended actions" list.';
  } else if (c.includes('roadmap')) {
    addendum =
      'Return a quarter-by-quarter roadmap as a Markdown table (Quarter | Theme | Key deliverables), then one short sequencing note.';
  } else if (c.includes('improve') || c.includes('suggest')) {
    addendum =
      'Suggest a few high-leverage, concrete improvements as a bullet list, ending with the single highest-priority one.';
  } else if (c.includes('task')) {
    addendum =
      'Break the idea into a structured task list grouped by milestone; give each task a short title and a point estimate, and a total at the end.';
  }
  return addendum ? `${BASE_SYSTEM}\n\n${addendum}` : BASE_SYSTEM;
}

/** Friendly, non-leaky message for an Anthropic SDK error. */
function anthropicErrorMessage(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) {
    return 'the configured Anthropic API key was rejected — check `ANTHROPIC_API_KEY`.';
  }
  if (err instanceof Anthropic.RateLimitError) {
    return 'the AI service is rate-limited right now — please try again shortly.';
  }
  if (err instanceof Anthropic.APIError) {
    // Billing exhaustion arrives as a 400 invalid_request_error — surface it clearly.
    if (err.message.toLowerCase().includes('credit balance')) {
      return 'the Anthropic account is out of credits — add credits in the Anthropic Console (Plans & Billing) to re-enable AI.';
    }
    return 'the AI service returned an error — please try again.';
  }
  return 'the AI request could not be completed.';
}

/** Stream a fixed string as word-sized SSE deltas so the typing animation still plays. */
function streamPlainText(text: string, sse: (data: unknown) => void): void {
  for (const chunk of text.match(/\s*\S+/g) ?? [text]) {
    sse({ type: 'delta', text: chunk });
  }
}

function toConversation(c: PrismaConversation): AiConversation {
  return {
    id: c.id,
    title: c.title,
    lastMessageAt: c.lastMessageAt.toISOString(),
    messageCount: c.messageCount,
    createdAt: c.createdAt.toISOString(),
  };
}

function toMessage(m: PrismaMessage): AiMessage {
  return {
    id: m.id,
    conversationId: m.conversationId,
    role: m.role,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  };
}

/** Short conversation title from the first user message. */
function titleFrom(content: string): string {
  const trimmed = content.trim().replace(/\s+/g, ' ');
  return trimmed.length > 40 ? `${trimmed.slice(0, 40)}…` : trimmed || 'New conversation';
}

function cuidish(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

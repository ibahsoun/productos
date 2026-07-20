import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { AiConversation, AiMessage } from '@productos/shared';
import { CurrentUser, type AuthUser } from '../auth/decorators/current-user.decorator';
import { AssistantService } from './assistant.service';
import { ChatDto } from './dto/chat.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { ConversationDto, MessageDto } from './dto/assistant-response.dto';

/**
 * AI Assistant API. Guarded globally by JwtAuthGuard; conversations are scoped to the
 * caller's (workspaceId, userId) taken from the JWT, never the client.
 */
@ApiTags('assistant')
@ApiBearerAuth()
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @Get('conversations')
  @ApiOperation({ summary: 'List the signed-in user’s conversations (newest activity first).' })
  @ApiOkResponse({ type: ConversationDto, isArray: true })
  conversations(@CurrentUser() user: AuthUser): Promise<AiConversation[]> {
    return this.assistant.listConversations(user.workspaceId, user.id);
  }

  @Post('conversations')
  @ApiOperation({ summary: 'Create a new (empty) conversation.' })
  @ApiCreatedResponse({ type: ConversationDto })
  createConversation(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateConversationDto,
  ): Promise<AiConversation> {
    return this.assistant.createConversation(user.workspaceId, user.id, dto.title);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'List messages in a conversation (oldest → newest).' })
  @ApiOkResponse({ type: MessageDto, isArray: true })
  messages(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<AiMessage[]> {
    return this.assistant.listMessages(user.workspaceId, user.id, id);
  }

  @Post('chat')
  @ApiOperation({
    summary: 'Send a message and stream the model reply as Server-Sent Events.',
    description:
      'Appends the user message, streams Anthropic deltas as `data: {"type":"delta","text":...}` ' +
      'events (with leading `meta` and trailing `done`), and persists the completed assistant ' +
      'message. Returns `text/event-stream`.',
  })
  @ApiProduces('text/event-stream')
  async chat(
    @CurrentUser() user: AuthUser,
    @Body() dto: ChatDto,
    @Res() res: Response,
  ): Promise<void> {
    await this.assistant.streamChat(user, dto.conversationId, dto.content, res, dto.context);
  }
}

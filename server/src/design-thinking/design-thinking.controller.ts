import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { DesignThinkingStep } from '@prisma/client';
import type { DesignThinkingNote } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { DesignThinkingService } from './design-thinking.service';
import { UpdateDesignThinkingNoteDto } from './dto/update-design-thinking-note.dto';
import { DesignThinkingNoteDto } from './dto/design-thinking-note.dto';

/**
 * Design-thinking REST API. Guarded globally by JwtAuthGuard; every action is scoped
 * to the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken
 * from the JWT, never from the client.
 */
@ApiTags('design-thinking')
@ApiBearerAuth()
@Controller('projects/:projectId/design-thinking')
export class DesignThinkingController {
  constructor(private readonly designThinking: DesignThinkingService) {}

  @Get()
  @ApiOperation({
    summary:
      'Get all five design-thinking steps in canonical order (empathize, define, ideate, prototype, test); unsaved steps come back as empty defaults.',
  })
  @ApiOkResponse({ type: DesignThinkingNoteDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<DesignThinkingNote[]> {
    return this.designThinking.findAll(workspaceId, projectId);
  }

  @Patch(':step')
  @ApiOperation({ summary: "Upsert one step's notes/completion." })
  @ApiParam({ name: 'step', enum: DesignThinkingStep })
  @ApiOkResponse({ type: DesignThinkingNoteDto })
  @ApiBadRequestResponse({ description: 'Unknown design-thinking step.' })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  upsert(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('step') step: string,
    @Body() dto: UpdateDesignThinkingNoteDto,
  ): Promise<DesignThinkingNote> {
    return this.designThinking.upsert(workspaceId, projectId, step, dto);
  }
}

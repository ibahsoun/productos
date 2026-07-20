import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { FeedbackEntry } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { BetaService } from './beta.service';
import { FeedbackEntryDto } from './dto/wave.dto';

/** Authed feedback listing across a project's waves (optionally one wave). */
@ApiTags('beta')
@ApiBearerAuth()
@Controller('projects/:projectId/feedback')
export class FeedbackController {
  constructor(private readonly beta: BetaService) {}

  @Get()
  @ApiOperation({ summary: "List feedback entries for a project's waves, newest first." })
  @ApiQuery({ name: 'waveId', required: false, description: 'Restrict to one wave.' })
  @ApiOkResponse({ type: FeedbackEntryDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Query('waveId') waveId?: string,
  ): Promise<FeedbackEntry[]> {
    return this.beta.findFeedback(workspaceId, projectId, waveId || undefined);
  }
}

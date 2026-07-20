import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { MeetingNote } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { MeetingsService } from './meetings.service';
import { CreateMeetingDto } from './dto/create-meeting.dto';
import { UpdateMeetingDto } from './dto/update-meeting.dto';
import { MeetingNoteDto } from './dto/meeting-note.dto';

/**
 * Meeting notes REST API. Guarded globally by JwtAuthGuard; every action is scoped to
 * the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from
 * the JWT, never from the client.
 */
@ApiTags('meetings')
@ApiBearerAuth()
@Controller('projects/:projectId/meetings')
export class MeetingsController {
  constructor(private readonly meetings: MeetingsService) {}

  @Get()
  @ApiOperation({ summary: "List a project's meeting notes (newest meeting first)." })
  @ApiOkResponse({ type: MeetingNoteDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<MeetingNote[]> {
    return this.meetings.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a meeting note.' })
  @ApiCreatedResponse({ type: MeetingNoteDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateMeetingDto,
  ): Promise<MeetingNote> {
    return this.meetings.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a meeting note.' })
  @ApiOkResponse({ type: MeetingNoteDto })
  @ApiNotFoundResponse({ description: 'No such project or meeting in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMeetingDto,
  ): Promise<MeetingNote> {
    return this.meetings.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a meeting note.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project or meeting in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.meetings.remove(workspaceId, projectId, id);
  }
}

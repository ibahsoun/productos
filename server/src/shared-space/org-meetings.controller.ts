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
import { CreateMeetingDto } from '../meetings/dto/create-meeting.dto';
import { UpdateMeetingDto } from '../meetings/dto/update-meeting.dto';
import { MeetingNoteDto } from '../meetings/dto/meeting-note.dto';
import { OrgMeetingsService } from './org-meetings.service';

/**
 * Organization-level meeting notes REST API (meetings not tied to any project).
 * Guarded globally by JwtAuthGuard; every action is scoped to the caller's
 * workspace via `@CurrentUser('workspaceId')`.
 */
@ApiTags('shared-space')
@ApiBearerAuth()
@Controller('organization/meetings')
export class OrgMeetingsController {
  constructor(private readonly meetings: OrgMeetingsService) {}

  @Get()
  @ApiOperation({ summary: 'List organization meeting notes (newest meeting first).' })
  @ApiOkResponse({ type: MeetingNoteDto, isArray: true })
  list(@CurrentUser('workspaceId') workspaceId: string): Promise<MeetingNote[]> {
    return this.meetings.findAll(workspaceId);
  }

  @Post()
  @ApiOperation({ summary: 'Create an organization meeting note.' })
  @ApiCreatedResponse({ type: MeetingNoteDto })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Body() dto: CreateMeetingDto,
  ): Promise<MeetingNote> {
    return this.meetings.create(workspaceId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an organization meeting note.' })
  @ApiOkResponse({ type: MeetingNoteDto })
  @ApiNotFoundResponse({ description: 'No such organization meeting in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMeetingDto,
  ): Promise<MeetingNote> {
    return this.meetings.update(workspaceId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an organization meeting note.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such organization meeting in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.meetings.remove(workspaceId, id);
  }
}

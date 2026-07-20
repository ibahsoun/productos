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
import type { Collaborator } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CollaboratorsService } from './collaborators.service';
import { CreateCollaboratorDto } from './dto/create-collaborator.dto';
import { UpdateCollaboratorDto } from './dto/update-collaborator.dto';
import { CollaboratorDto } from './dto/collaborator.dto';

/**
 * Collaborators REST API. Guarded globally by JwtAuthGuard; every action verifies the
 * parent project belongs to the caller's workspace (from the JWT, never the client).
 */
@ApiTags('collaborators')
@ApiBearerAuth()
@Controller('projects/:projectId/collaborators')
export class CollaboratorsController {
  constructor(private readonly collaborators: CollaboratorsService) {}

  @Get()
  @ApiOperation({ summary: "List a project's collaborators." })
  @ApiOkResponse({ type: CollaboratorDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<Collaborator[]> {
    return this.collaborators.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Invite a collaborator (status invited, fresh invite token).' })
  @ApiCreatedResponse({ type: CollaboratorDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateCollaboratorDto,
  ): Promise<Collaborator> {
    return this.collaborators.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a collaborator (incl. status).' })
  @ApiOkResponse({ type: CollaboratorDto })
  @ApiNotFoundResponse({ description: 'No such project/collaborator in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCollaboratorDto,
  ): Promise<Collaborator> {
    return this.collaborators.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a collaborator.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project/collaborator in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.collaborators.remove(workspaceId, projectId, id);
  }
}

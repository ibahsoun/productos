import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Put,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { EnvironmentKind } from '@prisma/client';
import type { ProjectEnvironment } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { EnvironmentsService } from './environments.service';
import { UpsertEnvironmentDto } from './dto/upsert-environment.dto';
import { ProjectEnvironmentDto } from './dto/project-environment.dto';

/**
 * Project environments REST API. Guarded globally by JwtAuthGuard; every action is
 * scoped to the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is
 * taken from the JWT, never from the client.
 */
@ApiTags('environments')
@ApiBearerAuth()
@Controller('projects/:projectId/environments')
export class EnvironmentsController {
  constructor(private readonly environments: EnvironmentsService) {}

  @Get()
  @ApiOperation({ summary: "List a project's environments (canonical kind order)." })
  @ApiOkResponse({ type: ProjectEnvironmentDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<ProjectEnvironment[]> {
    return this.environments.findAll(workspaceId, projectId);
  }

  @Put(':kind')
  @ApiOperation({ summary: 'Create or replace the environment of one kind.' })
  @ApiParam({ name: 'kind', enum: EnvironmentKind })
  @ApiOkResponse({ type: ProjectEnvironmentDto })
  @ApiBadRequestResponse({ description: 'Unknown environment kind.' })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  upsert(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('kind') kind: string,
    @Body() dto: UpsertEnvironmentDto,
  ): Promise<ProjectEnvironment> {
    return this.environments.upsert(workspaceId, projectId, kind, dto);
  }

  @Delete(':kind')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete the environment of one kind.' })
  @ApiParam({ name: 'kind', enum: EnvironmentKind })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiBadRequestResponse({ description: 'Unknown environment kind.' })
  @ApiNotFoundResponse({ description: 'No such project or environment in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('kind') kind: string,
  ): Promise<void> {
    return this.environments.remove(workspaceId, projectId, kind);
  }
}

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
import type { Project } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ImportProjectDto } from './dto/import-project.dto';
import { ProjectDto } from './dto/project.dto';

/**
 * Projects REST API. Guarded globally by JwtAuthGuard; every action is scoped to the
 * caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from the
 * JWT, never from the client.
 */
@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  @ApiOperation({ summary: 'List the workspace’s projects.' })
  @ApiOkResponse({ type: ProjectDto, isArray: true })
  list(@CurrentUser('workspaceId') workspaceId: string): Promise<Project[]> {
    return this.projects.findAll(workspaceId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single project by id.' })
  @ApiOkResponse({ type: ProjectDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  get(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<Project> {
    return this.projects.findOne(workspaceId, id);
  }

  @Get(':id/export')
  @ApiOperation({ summary: 'Export the project as a project.md markdown brief.' })
  @ApiOkResponse({ description: '{ filename, markdown }' })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  exportMarkdown(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<{ filename: string; markdown: string }> {
    return this.projects.exportMarkdown(workspaceId, id);
  }

  @Post('import')
  @ApiOperation({ summary: 'Import a project from a project.md / design.md markdown brief.' })
  @ApiCreatedResponse({ type: ProjectDto })
  importMarkdown(
    @CurrentUser('workspaceId') workspaceId: string,
    @Body() dto: ImportProjectDto,
  ): Promise<Project> {
    return this.projects.importFromMarkdown(workspaceId, dto);
  }

  @Post()
  @ApiOperation({ summary: 'Create a project.' })
  @ApiCreatedResponse({ type: ProjectDto })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Body() dto: CreateProjectDto,
  ): Promise<Project> {
    return this.projects.create(workspaceId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a project.' })
  @ApiOkResponse({ type: ProjectDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<Project> {
    return this.projects.update(workspaceId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a project.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.projects.remove(workspaceId, id);
  }
}

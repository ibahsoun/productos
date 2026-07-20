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
import type { Competitor } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CompetitorsService } from './competitors.service';
import { CreateCompetitorDto } from './dto/create-competitor.dto';
import { UpdateCompetitorDto } from './dto/update-competitor.dto';
import { CompetitorDto } from './dto/competitor.dto';

/**
 * Competitor research REST API. Guarded globally by JwtAuthGuard; every action is
 * scoped to the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is
 * taken from the JWT, never from the client.
 */
@ApiTags('competitors')
@ApiBearerAuth()
@Controller('projects/:projectId/competitors')
export class CompetitorsController {
  constructor(private readonly competitors: CompetitorsService) {}

  @Get()
  @ApiOperation({ summary: "List a project's competitors." })
  @ApiOkResponse({ type: CompetitorDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<Competitor[]> {
    return this.competitors.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Add a competitor.' })
  @ApiCreatedResponse({ type: CompetitorDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateCompetitorDto,
  ): Promise<Competitor> {
    return this.competitors.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a competitor.' })
  @ApiOkResponse({ type: CompetitorDto })
  @ApiNotFoundResponse({ description: 'No such project or competitor in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCompetitorDto,
  ): Promise<Competitor> {
    return this.competitors.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a competitor.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project or competitor in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.competitors.remove(workspaceId, projectId, id);
  }
}

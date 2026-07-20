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
import type { RoadmapItem } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RoadmapsService } from './roadmaps.service';
import { CreateRoadmapItemDto } from './dto/create-roadmap-item.dto';
import { UpdateRoadmapItemDto } from './dto/update-roadmap-item.dto';
import { RoadmapItemDto } from './dto/roadmap-item.dto';

/**
 * Roadmaps REST API. Guarded globally by JwtAuthGuard; every action is scoped to the
 * caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from the
 * JWT, never from the client.
 */
@ApiTags('roadmaps')
@ApiBearerAuth()
@Controller('roadmaps')
export class RoadmapsController {
  constructor(private readonly roadmaps: RoadmapsService) {}

  @Get()
  @ApiOperation({ summary: 'List the workspace’s roadmap items.' })
  @ApiOkResponse({ type: RoadmapItemDto, isArray: true })
  list(@CurrentUser('workspaceId') workspaceId: string): Promise<RoadmapItem[]> {
    return this.roadmaps.findAll(workspaceId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single roadmap item by id.' })
  @ApiOkResponse({ type: RoadmapItemDto })
  @ApiNotFoundResponse({ description: 'No such roadmap item in this workspace.' })
  get(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<RoadmapItem> {
    return this.roadmaps.findOne(workspaceId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a roadmap item.' })
  @ApiCreatedResponse({ type: RoadmapItemDto })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Body() dto: CreateRoadmapItemDto,
  ): Promise<RoadmapItem> {
    return this.roadmaps.create(workspaceId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a roadmap item.' })
  @ApiOkResponse({ type: RoadmapItemDto })
  @ApiNotFoundResponse({ description: 'No such roadmap item in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateRoadmapItemDto,
  ): Promise<RoadmapItem> {
    return this.roadmaps.update(workspaceId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a roadmap item.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such roadmap item in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.roadmaps.remove(workspaceId, id);
  }
}

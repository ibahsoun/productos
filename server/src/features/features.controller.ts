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
import type { Feature } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { FeaturesService } from './features.service';
import { CreateFeatureDto } from './dto/create-feature.dto';
import { UpdateFeatureDto } from './dto/update-feature.dto';
import { FeatureDto } from './dto/feature.dto';

/**
 * Features REST API. Guarded globally by JwtAuthGuard; every action is scoped to the
 * caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from the
 * JWT, never from the client.
 */
@ApiTags('features')
@ApiBearerAuth()
@Controller('projects/:projectId/features')
export class FeaturesController {
  constructor(private readonly features: FeaturesService) {}

  @Get()
  @ApiOperation({ summary: "List a project's features." })
  @ApiOkResponse({ type: FeatureDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<Feature[]> {
    return this.features.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a feature (appended at the end of the list).' })
  @ApiCreatedResponse({ type: FeatureDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateFeatureDto,
  ): Promise<Feature> {
    return this.features.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a feature.' })
  @ApiOkResponse({ type: FeatureDto })
  @ApiNotFoundResponse({ description: 'No such project or feature in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFeatureDto,
  ): Promise<Feature> {
    return this.features.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a feature.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project or feature in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.features.remove(workspaceId, projectId, id);
  }
}

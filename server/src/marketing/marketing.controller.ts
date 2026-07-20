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
import type { MarketingItem } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { MarketingService } from './marketing.service';
import { CreateMarketingItemDto } from './dto/create-marketing-item.dto';
import { UpdateMarketingItemDto } from './dto/update-marketing-item.dto';
import { MarketingItemDto } from './dto/marketing-item.dto';

/**
 * Marketing REST API (collaborations + growth offers). Guarded globally by
 * JwtAuthGuard; every action is scoped to the caller's workspace via
 * `@CurrentUser('workspaceId')` — the tenant is taken from the JWT, never the client.
 */
@ApiTags('marketing')
@ApiBearerAuth()
@Controller('projects/:projectId/marketing')
export class MarketingController {
  constructor(private readonly marketing: MarketingService) {}

  @Get()
  @ApiOperation({ summary: "List a project's marketing items." })
  @ApiOkResponse({ type: MarketingItemDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<MarketingItem[]> {
    return this.marketing.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a marketing item (collaboration or growth offer).' })
  @ApiCreatedResponse({ type: MarketingItemDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateMarketingItemDto,
  ): Promise<MarketingItem> {
    return this.marketing.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a marketing item.' })
  @ApiOkResponse({ type: MarketingItemDto })
  @ApiNotFoundResponse({ description: 'No such project or marketing item in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMarketingItemDto,
  ): Promise<MarketingItem> {
    return this.marketing.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a marketing item.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project or marketing item in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.marketing.remove(workspaceId, projectId, id);
  }
}

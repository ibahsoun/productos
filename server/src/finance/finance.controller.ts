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
import type { FinanceEntry } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { FinanceService } from './finance.service';
import { CreateFinanceEntryDto } from './dto/create-finance-entry.dto';
import { UpdateFinanceEntryDto } from './dto/update-finance-entry.dto';
import { FinanceEntryDto } from './dto/finance-entry.dto';

/**
 * Project finance REST API. Guarded globally by JwtAuthGuard; every action is scoped to
 * the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from
 * the JWT, never from the client.
 */
@ApiTags('finance')
@ApiBearerAuth()
@Controller('projects/:projectId/finance')
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Get()
  @ApiOperation({ summary: "List a project's finance entries (month asc, then createdAt asc)." })
  @ApiOkResponse({ type: FinanceEntryDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<FinanceEntry[]> {
    return this.finance.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a finance entry (investment, revenue, or expense).' })
  @ApiCreatedResponse({ type: FinanceEntryDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateFinanceEntryDto,
  ): Promise<FinanceEntry> {
    return this.finance.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a finance entry (month, kind, amount, category, description).' })
  @ApiOkResponse({ type: FinanceEntryDto })
  @ApiNotFoundResponse({ description: 'No such project or finance entry in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFinanceEntryDto,
  ): Promise<FinanceEntry> {
    return this.finance.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a finance entry.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project or finance entry in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.finance.remove(workspaceId, projectId, id);
  }
}

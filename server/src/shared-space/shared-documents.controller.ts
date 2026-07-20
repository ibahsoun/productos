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
import type { Document } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { DocumentDto } from './dto/document.dto';
import { SharedDocumentsService } from './shared-documents.service';

/**
 * Shared (workspace-wide) documents REST API — documents not tied to any project.
 * Guarded globally by JwtAuthGuard; every action is scoped to the caller's
 * workspace via `@CurrentUser('workspaceId')`.
 */
@ApiTags('shared-space')
@ApiBearerAuth()
@Controller('shared/documents')
export class SharedDocumentsController {
  constructor(private readonly documents: SharedDocumentsService) {}

  @Get()
  @ApiOperation({ summary: 'List shared documents (most recently updated first).' })
  @ApiOkResponse({ type: DocumentDto, isArray: true })
  list(@CurrentUser('workspaceId') workspaceId: string): Promise<Document[]> {
    return this.documents.findAll(workspaceId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a shared document (author = caller).' })
  @ApiCreatedResponse({ type: DocumentDto })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateDocumentDto,
  ): Promise<Document> {
    return this.documents.create(workspaceId, userId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a shared document.' })
  @ApiOkResponse({ type: DocumentDto })
  @ApiNotFoundResponse({ description: 'No such shared document in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateDocumentDto,
  ): Promise<Document> {
    return this.documents.update(workspaceId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a shared document.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such shared document in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.documents.remove(workspaceId, id);
  }
}

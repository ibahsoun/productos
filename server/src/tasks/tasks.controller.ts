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
  Query,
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
import type { Task } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { TaskDto } from './dto/task.dto';

/**
 * Tasks REST API. Guarded globally by JwtAuthGuard; every action is scoped to the
 * caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from the
 * JWT, never from the client. This module also owns the real write path (create + the
 * PATCH that persists Kanban status changes).
 */
@ApiTags('tasks')
@ApiBearerAuth()
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  @ApiOperation({ summary: 'List tasks, optionally filtered by project, product, status or assignee.' })
  @ApiOkResponse({ type: TaskDto, isArray: true })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Query() query: TaskQueryDto,
  ): Promise<Task[]> {
    return this.tasks.findAll(workspaceId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single task by id.' })
  @ApiOkResponse({ type: TaskDto })
  @ApiNotFoundResponse({ description: 'No such task in this workspace.' })
  get(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<Task> {
    return this.tasks.findOne(workspaceId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a task (key is derived from the parent product).' })
  @ApiCreatedResponse({ type: TaskDto })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Body() dto: CreateTaskDto,
  ): Promise<Task> {
    return this.tasks.create(workspaceId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a task. Used by the Kanban drag to persist status changes.' })
  @ApiOkResponse({ type: TaskDto })
  @ApiNotFoundResponse({ description: 'No such task in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
  ): Promise<Task> {
    return this.tasks.update(workspaceId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a task.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such task in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.tasks.remove(workspaceId, id);
  }
}

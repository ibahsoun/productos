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
import type { ProjectTodo } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TodosService } from './todos.service';
import { CreateTodoDto } from './dto/create-todo.dto';
import { UpdateTodoDto } from './dto/update-todo.dto';
import { ProjectTodoDto } from './dto/project-todo.dto';

/**
 * Project todos REST API. Guarded globally by JwtAuthGuard; every action is scoped to
 * the caller's workspace via `@CurrentUser('workspaceId')` — the tenant is taken from
 * the JWT, never from the client.
 */
@ApiTags('todos')
@ApiBearerAuth()
@Controller('projects/:projectId/todos')
export class TodosController {
  constructor(private readonly todos: TodosService) {}

  @Get()
  @ApiOperation({ summary: "List a project's todos." })
  @ApiOkResponse({ type: ProjectTodoDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<ProjectTodo[]> {
    return this.todos.findAll(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a todo (appended at the end of the list).' })
  @ApiCreatedResponse({ type: ProjectTodoDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateTodoDto,
  ): Promise<ProjectTodo> {
    return this.todos.create(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a todo (title, done, order).' })
  @ApiOkResponse({ type: ProjectTodoDto })
  @ApiNotFoundResponse({ description: 'No such project or todo in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTodoDto,
  ): Promise<ProjectTodo> {
    return this.todos.update(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a todo.' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project or todo in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.todos.remove(workspaceId, projectId, id);
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { GithubService } from './github.service';
import { LinkGithubDto, SyncGithubDto } from './dto/link-github.dto';
import {
  GithubIntegrationViewDto,
  GithubStatusDto,
  GithubSyncResultDto,
} from './dto/github-view.dto';

/**
 * Per-project GitHub integration. Guarded globally by JwtAuthGuard; the tenant comes
 * from the JWT via `@CurrentUser('workspaceId')`, never from the client.
 */
@ApiTags('github')
@ApiBearerAuth()
@Controller('projects/:projectId/github')
export class GithubController {
  constructor(private readonly github: GithubService) {}

  @Get()
  @ApiOperation({ summary: 'Get the GitHub integration status for a project.' })
  @ApiOkResponse({ type: GithubStatusDto })
  status(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<GithubStatusDto> {
    return this.github.status(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({
    summary:
      'Link a GitHub repo: the requirements markdown file it contains is auto-translated into tasks.',
  })
  @ApiCreatedResponse({ type: GithubIntegrationViewDto })
  @ApiBadRequestResponse({ description: 'Repo, branch or file not found / not accessible.' })
  link(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: LinkGithubDto,
  ): Promise<GithubIntegrationViewDto> {
    return this.github.link(workspaceId, projectId, dto);
  }

  @Post('sync')
  @ApiOperation({
    summary: 'Fetch the requirements file now and generate tasks if it changed.',
  })
  @ApiOkResponse({ type: GithubSyncResultDto })
  @ApiNotFoundResponse({ description: 'Project is not linked to GitHub.' })
  @HttpCode(HttpStatus.OK)
  sync(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: SyncGithubDto,
  ): Promise<GithubSyncResultDto> {
    return this.github.sync(workspaceId, projectId, Boolean(dto?.force));
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Unlink the GitHub repo (generated tasks are kept).' })
  @ApiNoContentResponse({ description: 'Unlinked.' })
  @ApiNotFoundResponse({ description: 'Project is not linked to GitHub.' })
  unlink(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<void> {
    return this.github.unlink(workspaceId, projectId);
  }
}

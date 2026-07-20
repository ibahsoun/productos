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
import type { BetaWave } from '@productos/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { BetaService } from './beta.service';
import { CreateWaveDto } from './dto/create-wave.dto';
import { UpdateWaveDto } from './dto/update-wave.dto';
import { WaveDto } from './dto/wave.dto';

/**
 * Beta waves REST API. Guarded globally by JwtAuthGuard; every action verifies the
 * parent project belongs to the caller's workspace (from the JWT, never the client).
 */
@ApiTags('beta')
@ApiBearerAuth()
@Controller('projects/:projectId/waves')
export class WavesController {
  constructor(private readonly beta: BetaService) {}

  @Get()
  @ApiOperation({ summary: "List a project's beta waves." })
  @ApiOkResponse({ type: WaveDto, isArray: true })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  list(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<BetaWave[]> {
    return this.beta.findWaves(workspaceId, projectId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a beta wave (fresh feedback token, order = max+1).' })
  @ApiCreatedResponse({ type: WaveDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  create(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() dto: CreateWaveDto,
  ): Promise<BetaWave> {
    return this.beta.createWave(workspaceId, projectId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a beta wave.' })
  @ApiOkResponse({ type: WaveDto })
  @ApiNotFoundResponse({ description: 'No such project/wave in this workspace.' })
  update(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
    @Body() dto: UpdateWaveDto,
  ): Promise<BetaWave> {
    return this.beta.updateWave(workspaceId, projectId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a beta wave (its feedback entries cascade).' })
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ description: 'No such project/wave in this workspace.' })
  remove(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ): Promise<void> {
    return this.beta.removeWave(workspaceId, projectId, id);
  }
}

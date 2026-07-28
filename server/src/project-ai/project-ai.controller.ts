import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ProjectAiService, type FeatureSuggestion } from './project-ai.service';
import { FeatureChatDto } from './dto/feature-chat.dto';
import { GrowthTipsDto } from './dto/growth-tips.dto';
import {
  BundleSplitResponseDto,
  FeatureChatResponseDto,
  GrowthTipsResponseDto,
  SuggestFeaturesResponseDto,
} from './dto/ai-responses.dto';

/**
 * Project-scoped AI endpoints (non-streaming). Guarded globally by JwtAuthGuard; every
 * action verifies the project belongs to the caller's workspace (from the JWT, never
 * the client). Nothing is persisted — the client posts accepted ideas to /features.
 */
@ApiTags('project-ai')
@ApiBearerAuth()
@Controller('projects/:id/ai')
export class ProjectAiController {
  constructor(private readonly ai: ProjectAiService) {}

  @Post('suggest-features')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask the AI for 5-8 new feature ideas for the project.' })
  @ApiOkResponse({ type: SuggestFeaturesResponseDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  @ApiServiceUnavailableResponse({ description: 'AI is not configured (no API key or ADC credentials).' })
  @ApiBadGatewayResponse({ description: 'The AI returned an unusable response.' })
  suggestFeatures(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<{ suggestions: FeatureSuggestion[] }> {
    return this.ai.suggestFeatures(workspaceId, id);
  }

  @Post('bundle-split')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask the AI for pricing bundles + code-splitting suggestions (markdown).' })
  @ApiOkResponse({ type: BundleSplitResponseDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  @ApiServiceUnavailableResponse({ description: 'AI is not configured (no API key or ADC credentials).' })
  @ApiBadGatewayResponse({ description: 'The AI returned an unusable response.' })
  bundleSplit(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
  ): Promise<{ markdown: string }> {
    return this.ai.bundleSplit(workspaceId, id);
  }

  @Post('growth-tips')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ask the AI for growth & pricing tactics tailored to the project (markdown).' })
  @ApiOkResponse({ type: GrowthTipsResponseDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  @ApiServiceUnavailableResponse({ description: 'AI is not configured (no API key or ADC credentials).' })
  @ApiBadGatewayResponse({ description: 'The AI returned an unusable response.' })
  growthTips(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: GrowthTipsDto,
  ): Promise<{ markdown: string }> {
    return this.ai.growthTips(workspaceId, id, dto);
  }

  @Post('feature-chat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Product-copilot chat that also extracts feature ideas from the last user message.' })
  @ApiOkResponse({ type: FeatureChatResponseDto })
  @ApiNotFoundResponse({ description: 'No such project in this workspace.' })
  @ApiServiceUnavailableResponse({ description: 'AI is not configured (no API key or ADC credentials).' })
  @ApiBadGatewayResponse({ description: 'The AI returned an unusable response.' })
  featureChat(
    @CurrentUser('workspaceId') workspaceId: string,
    @Param('id') id: string,
    @Body() dto: FeatureChatDto,
  ): Promise<{ reply: string; features: FeatureSuggestion[] }> {
    return this.ai.featureChat(workspaceId, id, dto.messages);
  }
}
